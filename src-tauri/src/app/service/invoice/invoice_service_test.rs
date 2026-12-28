use super::*;
use crate::test_support::FixedClock;

#[test]
fn last_day_of_month_handles_regular_and_leap_years() {
    assert_eq!(last_day_of_month(2026, 1).unwrap(), "2026-01-31");
    assert_eq!(last_day_of_month(2026, 12).unwrap(), "2026-12-31");
    assert_eq!(last_day_of_month(2024, 2).unwrap(), "2024-02-29");
    assert_eq!(last_day_of_month(2026, 2).unwrap(), "2026-02-28");
}

#[test]
fn paid_date_kept_for_paid_and_cleared_otherwise() {
    let clock = FixedClock::at("2026-03-10 09:00:00");
    let kept = resolve_paid_date(&InvoiceStatus::Paid, Some("2026-07-01"), &clock);
    assert_eq!(kept, Some("2026-07-01".to_string()));

    let defaulted = resolve_paid_date(&InvoiceStatus::Paid, None, &clock);
    assert_eq!(defaulted, Some("2026-03-10".to_string()));

    let cleared = resolve_paid_date(&InvoiceStatus::Issued, Some("2026-07-01"), &clock);
    assert_eq!(cleared, None);
}

#[test]
fn extract_year_requires_valid_date() {
    assert_eq!(extract_year("2026-07-04").unwrap(), 2026);
    assert!(extract_year("not-a-date").is_err());
}

#[test]
fn invoice_number_falls_back_to_current_when_not_provided() {
    assert_eq!(resolve_invoice_number(None, "007").unwrap(), 7);
    assert_eq!(resolve_invoice_number(Some(""), "007").unwrap(), 7);
    assert_eq!(resolve_invoice_number(Some("  "), "007").unwrap(), 7);
    assert_eq!(resolve_invoice_number(Some("12"), "007").unwrap(), 12);
    assert_eq!(resolve_invoice_number(Some(" 042 "), "007").unwrap(), 42);
}

#[test]
fn invoice_number_rejects_non_positive_or_non_numeric() {
    assert!(resolve_invoice_number(Some("0"), "007").is_err());
    assert!(resolve_invoice_number(Some("-3"), "007").is_err());
    assert!(resolve_invoice_number(Some("abc"), "007").is_err());
}

async fn test_db() -> DatabaseConnection {
    use sea_orm::Database;
    use sea_orm_migration::MigratorTrait;

    let db = Database::connect("sqlite::memory:").await.unwrap();
    crate::migration::Migrator::up(&db, None).await.unwrap();
    db.execute_unprepared(
        "INSERT INTO clients (client_type, first_name, last_name, fiscal_code,
         address, city, province, zip_code, phone, sts_authorization)
         VALUES ('persona_fisica', 'Luca', 'Bianchi', 'BNCLCU85B02H501K',
         'Via Milano 2', 'Roma', 'RM', '00100', '', 0)",
    )
    .await
    .unwrap();
    db
}

fn invoice_input(issue_date: &str) -> CreateInvoiceInput {
    CreateInvoiceInput {
        client_id: 1,
        issue_date: issue_date.to_string(),
        due_date: None,
        status: InvoiceStatus::Issued,
        payment_method: crate::app::model::invoice::PaymentMethod::Bonifico,
        notes: String::new(),
        apply_enpap: true,
        hide_quantity: None,
        lines: vec![InvoiceLineInput {
            service_id: None,
            description: "Seduta di psicoterapia".to_string(),
            quantity: 1,
            unit_price: 70.0,
            vat_rate: 0.0,
            amount_override: None,
        }],
    }
}

fn update_input_from(invoice: &Invoice, new_number: Option<&str>) -> UpdateInvoiceInput {
    UpdateInvoiceInput {
        id: invoice.id,
        client_id: invoice.client_id,
        invoice_number: new_number.map(str::to_string),
        issue_date: invoice.issue_date.clone(),
        due_date: None,
        status: InvoiceStatus::Issued,
        payment_method: crate::app::model::invoice::PaymentMethod::Bonifico,
        notes: String::new(),
        apply_enpap: true,
        hide_quantity: None,
        paid_date: None,
        lines: invoice
            .lines
            .iter()
            .map(|l| InvoiceLineInput {
                service_id: l.service_id,
                description: l.description.clone(),
                quantity: l.quantity,
                unit_price: l.unit_price,
                vat_rate: l.vat_rate,
                amount_override: l.amount_override,
            })
            .collect(),
    }
}

/// The full update path: the checks, then the change.
async fn save_update(
    db: &DatabaseConnection,
    clock: &dyn Clock,
    input: UpdateInvoiceInput,
) -> Result<Invoice, AppError> {
    let checked = check_update(db, input).await?;
    update(db, clock, checked).await
}

#[tokio::test]
async fn renumbering_enforces_uniqueness_per_year_and_fills_gaps() {
    let db = test_db().await;

    let first = create(&db, &FixedClock::default(), invoice_input("2026-03-01"))
        .await
        .unwrap();
    let second = create(&db, &FixedClock::default(), invoice_input("2026-04-01"))
        .await
        .unwrap();
    assert_eq!(first.invoice_number, "001");
    assert_eq!(second.invoice_number, "002");

    // Taking a number already in use must fail with a clear message.
    let err = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&second, Some("001")),
    )
    .await
    .unwrap_err();
    assert!(err.to_string().contains("già utilizzato"));

    // Renumbering to a free number works and is zero-padded.
    let renumbered = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&second, Some("7")),
    )
    .await
    .unwrap();
    assert_eq!(renumbered.invoice_number, "007");

    // The freed number 002 can now be reassigned (gap filling), keeping dates in order.
    let third = create(&db, &FixedClock::default(), invoice_input("2026-04-01"))
        .await
        .unwrap();
    let filled = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&third, Some("2")),
    )
    .await
    .unwrap();
    assert_eq!(filled.invoice_number, "002");

    // Update without a number keeps the current one.
    let untouched = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&renumbered, None),
    )
    .await
    .unwrap();
    assert_eq!(untouched.invoice_number, "007");
}

#[tokio::test]
async fn moving_issue_date_to_another_year_updates_year_column() {
    let db = test_db().await;

    let invoice = create(&db, &FixedClock::default(), invoice_input("2026-03-01"))
        .await
        .unwrap();
    assert_eq!(invoice.year, 2026);

    let mut input = update_input_from(&invoice, None);
    input.issue_date = "2025-12-31".to_string();
    let moved = save_update(&db, &FixedClock::default(), input)
        .await
        .unwrap();
    assert_eq!(moved.year, 2025);
}

async fn set_profile(db: &DatabaseConnection, tax_regime: &str) {
    db.execute_unprepared(&format!(
        "INSERT INTO professional_config (id, tax_regime) VALUES (1, '{tax_regime}')
         ON CONFLICT(id) DO UPDATE SET tax_regime = excluded.tax_regime"
    ))
    .await
    .unwrap();
}

fn package_input() -> CreateInvoiceInput {
    let mut input = invoice_input("2026-03-01");
    input.lines[0].quantity = 4;
    input.lines[0].amount_override = Some(250.0);
    input
}

#[tokio::test]
async fn hand_typed_amount_is_taxed_and_kept_on_the_line() {
    let db = test_db().await;

    let invoice = create(&db, &FixedClock::default(), package_input())
        .await
        .unwrap();
    assert_eq!(invoice.total_net, 250.0);
    assert_eq!(invoice.contributo_enpap, 5.04);
    assert_eq!(invoice.total_due, 257.04);
    assert_eq!(invoice.lines[0].amount_override, Some(250.0));
    assert_eq!(invoice.lines[0].line_total, 250.0);

    // Saving it again unchanged keeps the amount instead of recomputing 4 × 70.
    let resaved = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&invoice, None),
    )
    .await
    .unwrap();
    assert_eq!(resaved.total_net, 250.0);
}

#[tokio::test]
async fn invalid_hand_typed_amount_is_refused() {
    let db = test_db().await;
    let mut input = package_input();
    input.lines[0].amount_override = Some(-1.0);
    assert!(create(&db, &FixedClock::default(), input).await.is_err());
}

#[tokio::test]
async fn ordinario_leaves_bollo_out_of_enpap() {
    let db = test_db().await;
    set_profile(&db, "ordinario").await;

    let mut input = invoice_input("2026-03-01");
    input.lines[0].unit_price = 100.0;
    let invoice = create(&db, &FixedClock::default(), input).await.unwrap();
    assert!(invoice.marca_da_bollo);
    assert_eq!(invoice.contributo_enpap, 2.0);
}

#[tokio::test]
async fn forfettario_puts_bollo_in_enpap() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;

    let mut input = invoice_input("2026-03-01");
    input.lines[0].unit_price = 100.0;
    let invoice = create(&db, &FixedClock::default(), input).await.unwrap();
    assert!(invoice.marca_da_bollo);
    assert_eq!(invoice.contributo_enpap, 2.04);
}

#[tokio::test]
async fn the_issue_date_decides_the_enpap_rate_the_invoice_keeps() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;

    let mut before = invoice_input("2026-12-31");
    before.lines[0].unit_price = 100.0;
    let old = create(&db, &FixedClock::default(), before).await.unwrap();
    assert_eq!((old.enpap_rate, old.contributo_enpap), (2.0, 2.04));

    let mut after = invoice_input("2027-01-15");
    after.lines[0].unit_price = 100.0;
    let new = create(&db, &FixedClock::default(), after).await.unwrap();
    assert_eq!((new.enpap_rate, new.contributo_enpap), (4.0, 4.08));
}

#[tokio::test]
async fn an_update_keeps_the_rate_of_the_date_and_follows_a_date_moved_into_2027() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;
    let mut input = invoice_input("2026-12-20");
    input.lines[0].unit_price = 100.0;
    let created = create(&db, &FixedClock::default(), input).await.unwrap();

    let unchanged = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&created, None),
    )
    .await
    .unwrap();
    assert_eq!(
        (unchanged.enpap_rate, unchanged.contributo_enpap),
        (2.0, 2.04)
    );

    let mut move_into_2027 = update_input_from(&created, None);
    move_into_2027.issue_date = "2027-01-05".to_string();
    let moved = save_update(&db, &FixedClock::default(), move_into_2027)
        .await
        .unwrap();
    assert_eq!((moved.enpap_rate, moved.contributo_enpap), (4.0, 4.08));
}

#[tokio::test]
async fn the_preview_reports_the_rate_of_the_issue_date() {
    let db = test_db().await;
    let lines = invoice_input("2027-01-15").lines;

    let totals = preview_totals(&db, &lines, true, "2027-01-15")
        .await
        .unwrap();
    assert_eq!(totals.enpap_rate, 4.0);
    assert!(preview_totals(&db, &lines, true, "").await.is_err());
}

#[tokio::test]
async fn bollo_counts_enpap_in_2027_but_not_in_2026() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;

    let mut in_2026 = invoice_input("2026-06-15");
    in_2026.lines[0].unit_price = 76.0;
    let inv_2026 = create(&db, &FixedClock::default(), in_2026).await.unwrap();
    assert!(!inv_2026.marca_da_bollo);

    let mut in_2027 = invoice_input("2027-01-15");
    in_2027.lines[0].unit_price = 75.0;
    let inv_2027 = create(&db, &FixedClock::default(), in_2027).await.unwrap();
    assert!(inv_2027.marca_da_bollo);
    assert_eq!(inv_2027.contributo_enpap, 3.08);
    assert_eq!(inv_2027.total_due, 80.08);
}

#[tokio::test]
async fn quantity_visibility_follows_patient_then_profile() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;
    db.execute_unprepared("UPDATE professional_config SET hide_quantity_in_invoice = 1")
        .await
        .unwrap();

    let from_profile = create(&db, &FixedClock::default(), invoice_input("2026-03-01"))
        .await
        .unwrap();
    assert!(from_profile.hide_quantity);

    db.execute_unprepared("UPDATE clients SET hide_quantity_in_invoice = 0")
        .await
        .unwrap();
    let from_patient = create(&db, &FixedClock::default(), invoice_input("2026-03-02"))
        .await
        .unwrap();
    assert!(!from_patient.hide_quantity);

    let mut explicit = invoice_input("2026-03-03");
    explicit.hide_quantity = Some(true);
    assert!(
        create(&db, &FixedClock::default(), explicit)
            .await
            .unwrap()
            .hide_quantity
    );
}

#[tokio::test]
async fn update_without_visibility_keeps_the_saved_one() {
    let db = test_db().await;
    let mut input = invoice_input("2026-03-01");
    input.hide_quantity = Some(true);
    let invoice = create(&db, &FixedClock::default(), input).await.unwrap();

    let kept = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&invoice, None),
    )
    .await
    .unwrap();
    assert!(kept.hide_quantity);

    let mut shown = update_input_from(&invoice, None);
    shown.hide_quantity = Some(false);
    assert!(
        !save_update(&db, &FixedClock::default(), shown)
            .await
            .unwrap()
            .hide_quantity
    );
}

#[tokio::test]
async fn a_new_invoice_cannot_predate_the_last_one_of_the_year() {
    let db = test_db().await;
    create(&db, &FixedClock::default(), invoice_input("2026-04-10"))
        .await
        .unwrap();

    let error = create(&db, &FixedClock::default(), invoice_input("2026-04-09"))
        .await
        .unwrap_err();

    assert!(matches!(error, AppError::Conflict(_)));
    assert!(
        create(&db, &FixedClock::default(), invoice_input("2026-04-10"))
            .await
            .is_ok()
    );
}

#[tokio::test]
async fn a_zero_total_invoice_is_refused() {
    let db = test_db().await;
    let mut input = invoice_input("2026-03-01");
    input.lines[0].unit_price = 0.0;

    let error = create(&db, &FixedClock::default(), input)
        .await
        .unwrap_err();

    assert!(matches!(error, AppError::Invalid(_)));
}

async fn completed_session(db: &DatabaseConnection, date: &str, service_id: &str) {
    db.execute_unprepared(&format!(
        "INSERT INTO appointments (client_id, service_id, date, start_time, end_time, status)
         VALUES (1, {service_id}, '{date}', '10:00', '11:00', 'completed')"
    ))
    .await
    .unwrap();
}

fn monthly_input(issue_date: Option<&str>) -> GenerateMonthlyInput {
    GenerateMonthlyInput {
        year: 2026,
        month: 3,
        client_ids: vec![1],
        payment_method: crate::app::model::invoice::PaymentMethod::Bonifico,
        apply_enpap: true,
        issue_date: issue_date.map(str::to_string),
    }
}

#[tokio::test]
async fn monthly_invoicing_refuses_sessions_without_a_price() {
    let db = test_db().await;
    completed_session(&db, "2026-03-05", "NULL").await;

    let preview = preview_monthly(&db, 2026, 3).await.unwrap();
    assert!(preview[0].missing_price);

    let error = generate_monthly(&db, &FixedClock::default(), monthly_input(None))
        .await
        .unwrap_err();
    assert!(error.to_string().contains("Luca Bianchi"));
    assert!(next_number(&db, 2026).await.unwrap() == "001");
}

#[tokio::test]
async fn monthly_invoicing_takes_an_explicit_issue_date() {
    let db = test_db().await;
    db.execute_unprepared(
        "INSERT INTO services (name, default_price, vat_rate) VALUES ('Colloquio', 70.0, 0.0)",
    )
    .await
    .unwrap();
    completed_session(&db, "2026-03-05", "1").await;
    create(&db, &FixedClock::default(), invoice_input("2026-04-02"))
        .await
        .unwrap();

    let late = generate_monthly(&db, &FixedClock::default(), monthly_input(None))
        .await
        .unwrap_err();
    assert!(matches!(late, AppError::Conflict(_)));

    let created = generate_monthly(
        &db,
        &FixedClock::default(),
        monthly_input(Some("2026-04-03")),
    )
    .await
    .unwrap();
    assert_eq!(created[0].issue_date, "2026-04-03");
    assert_eq!(created[0].invoice_number, "002");
}

#[tokio::test]
async fn a_new_invoice_is_stamped_by_the_clock() {
    let db = test_db().await;
    let clock = FixedClock::at("2026-05-04 08:30:00");

    let invoice = create(&db, &clock, invoice_input("2026-05-04"))
        .await
        .unwrap();

    assert_eq!(invoice.created_at, "2026-05-04 08:30:00");
    assert_eq!(invoice.updated_at, "2026-05-04 08:30:00");
}

#[tokio::test]
async fn issued_invoice_keeps_its_regime_after_profile_change_while_draft_takes_the_new_one() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;

    let mut issued_in = invoice_input("2026-03-01");
    issued_in.lines[0].unit_price = 100.0;
    let issued = create(&db, &FixedClock::default(), issued_in)
        .await
        .unwrap();
    assert_eq!(issued.tax_regime, InvoiceRegime::Forfettario);

    let mut draft_in = invoice_input("2026-03-02");
    draft_in.status = InvoiceStatus::Draft;
    draft_in.lines[0].unit_price = 100.0;
    let draft = create(&db, &FixedClock::default(), draft_in).await.unwrap();
    assert_eq!(draft.tax_regime, InvoiceRegime::Forfettario);

    set_profile(&db, "ordinario").await;

    // Updating the issued invoice in the same year preserves forfettario and its totals.
    let updated_issued = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&issued, None),
    )
    .await
    .unwrap();
    assert_eq!(updated_issued.tax_regime, InvoiceRegime::Forfettario);
    assert_eq!(updated_issued.ritenuta_acconto, 0.0);
    assert_eq!(updated_issued.contributo_enpap, 2.04);

    // Updating a draft picks up the new profile regime (ordinario) and recomputes totals.
    let updated_draft = save_update(&db, &FixedClock::default(), update_input_from(&draft, None))
        .await
        .unwrap();
    assert_eq!(updated_draft.tax_regime, InvoiceRegime::Ordinario);
    assert_eq!(updated_draft.ritenuta_acconto, 20.4);
    assert_eq!(updated_draft.contributo_enpap, 2.0);

    // Moving the issued invoice to another year adopts the current profile regime.
    let mut moved_in = update_input_from(&updated_issued, None);
    moved_in.issue_date = "2027-01-10".to_string();
    let moved = save_update(&db, &FixedClock::default(), moved_in)
        .await
        .unwrap();
    assert_eq!(moved.tax_regime, InvoiceRegime::Ordinario);
    assert!(moved.ritenuta_acconto > 0.0);
}

#[tokio::test]
async fn bulk_status_update_does_not_change_the_invoice_regime() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;

    let mut draft_in = invoice_input("2026-03-01");
    draft_in.status = InvoiceStatus::Draft;
    let draft = create(&db, &FixedClock::default(), draft_in).await.unwrap();

    set_profile(&db, "ordinario").await;

    bulk_update_status(
        &db,
        &FixedClock::default(),
        BulkUpdateStatusInput {
            ids: vec![draft.id],
            status: InvoiceStatus::Issued,
            paid_date: None,
        },
    )
    .await
    .unwrap();

    let reloaded = get(&db, draft.id).await.unwrap();
    assert_eq!(reloaded.status, InvoiceStatus::Issued);
    assert_eq!(reloaded.tax_regime, InvoiceRegime::Forfettario);
}

#[tokio::test]
async fn unknown_stored_tax_regime_returns_an_error() {
    let db = test_db().await;
    let invoice = create(&db, &FixedClock::default(), invoice_input("2026-03-01"))
        .await
        .unwrap();
    db.execute_unprepared(&format!(
        "UPDATE invoices SET tax_regime = 'inventato' WHERE id = {}",
        invoice.id
    ))
    .await
    .unwrap();

    let err = get(&db, invoice.id).await.unwrap_err();
    assert!(matches!(err, AppError::Invalid(_)));
}

#[tokio::test]
async fn migration_backfills_invoice_regime_from_profile_or_defaults_to_forfettario() {
    use sea_orm::Database;
    use sea_orm_migration::MigratorTrait;

    for (profile_regime, expected) in [
        (Some("ordinario"), InvoiceRegime::Ordinario),
        (None, InvoiceRegime::Forfettario),
    ] {
        let db = Database::connect("sqlite::memory:").await.unwrap();
        crate::migration::Migrator::up(&db, Some(13)).await.unwrap();
        db.execute_unprepared(
            "INSERT INTO clients (client_type, first_name, last_name, fiscal_code,
             address, city, province, zip_code, phone, sts_authorization)
             VALUES ('persona_fisica', 'Luca', 'Bianchi', 'BNCLCU85B02H501K',
             'Via Milano 2', 'Roma', 'RM', '00100', '', 0)",
        )
        .await
        .unwrap();
        if let Some(regime) = profile_regime {
            set_profile(&db, regime).await;
        }
        db.execute_unprepared(
            "INSERT INTO invoices
             (client_id, invoice_number, year, issue_date, status, payment_method, notes,
              apply_enpap, contributo_enpap, enpap_rate, ritenuta_acconto, marca_da_bollo,
              total_net, total_tax, total_gross, total_due, hide_quantity, created_at, updated_at)
             VALUES (1, '001', 2026, '2026-03-01', 'paid', 'bonifico', '',
              1, 2.0, 2.0, 0.0, 1, 100.0, 0.0, 102.0, 104.0, 0, '2026-03-01', '2026-03-01')",
        )
        .await
        .unwrap();

        crate::migration::Migrator::up(&db, None).await.unwrap();

        let migrated = get(&db, 1).await.unwrap();
        assert_eq!(migrated.tax_regime, expected);
    }
}

#[tokio::test]
async fn confirmed_ordinary_vat_year_issues_forfettario_iva_ordinaria_without_withholding() {
    let db = test_db().await;
    set_profile(&db, "forfettario").await;
    vat_year_repository::upsert(&db, 2027, true).await.unwrap();

    let mut input_2027 = invoice_input("2027-03-01");
    input_2027.lines[0].unit_price = 100.0;
    let inv_2027 = create(&db, &FixedClock::default(), input_2027)
        .await
        .unwrap();
    assert_eq!(inv_2027.tax_regime, InvoiceRegime::ForfettarioIvaOrdinaria);
    assert_eq!(inv_2027.ritenuta_acconto, 0.0);
    assert!(inv_2027.marca_da_bollo);
    assert_eq!(inv_2027.contributo_enpap, 4.08);

    // An unconfirmed year stays plain forfettario.
    let inv_2026 = create(&db, &FixedClock::default(), invoice_input("2026-03-01"))
        .await
        .unwrap();
    assert_eq!(inv_2026.tax_regime, InvoiceRegime::Forfettario);

    // Disabling 2027 keeps the already-issued invoice's regime, while a draft picks up the change.
    let mut draft_input = invoice_input("2027-03-02");
    draft_input.status = InvoiceStatus::Draft;
    let draft_2027 = create(&db, &FixedClock::default(), draft_input)
        .await
        .unwrap();
    assert_eq!(
        draft_2027.tax_regime,
        InvoiceRegime::ForfettarioIvaOrdinaria
    );

    vat_year_repository::upsert(&db, 2027, false).await.unwrap();

    let updated_issued = save_update(
        &db,
        &FixedClock::default(),
        update_input_from(&inv_2027, None),
    )
    .await
    .unwrap();
    assert_eq!(
        updated_issued.tax_regime,
        InvoiceRegime::ForfettarioIvaOrdinaria
    );

    let mut updated_draft_input = update_input_from(&draft_2027, None);
    updated_draft_input.status = InvoiceStatus::Draft;
    let updated_draft = save_update(&db, &FixedClock::default(), updated_draft_input)
        .await
        .unwrap();
    assert_eq!(updated_draft.tax_regime, InvoiceRegime::Forfettario);
}
