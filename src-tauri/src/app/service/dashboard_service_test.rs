use super::*;

fn total(month: i64, revenue: f64, invoice_count: i64) -> MonthTotal {
    MonthTotal {
        month,
        revenue,
        invoice_count,
    }
}

#[test]
fn monthly_revenue_fills_every_month_in_order() {
    let months = monthly_revenue(&[total(3, 160.0, 2), total(11, 80.0, 1)]);
    assert_eq!(months.len(), 12);
    assert_eq!(months[0].month_name, "Gennaio");
    assert_eq!(months[0].revenue, 0.0);
    assert_eq!(months[2].revenue, 160.0);
    assert_eq!(months[2].invoice_count, 2);
    assert_eq!(months[10].month_name, "Novembre");
    assert_eq!(months[10].invoice_count, 1);
}

#[test]
fn monthly_revenue_without_totals_is_all_zero() {
    let months = monthly_revenue(&[]);
    assert!(months
        .iter()
        .all(|m| m.revenue == 0.0 && m.invoice_count == 0));
}

async fn setup_db(profile_regime: &str) -> DatabaseConnection {
    use sea_orm::ConnectionTrait;

    let db = crate::test_support::empty_database::setup().await;
    db.execute_unprepared(&format!(
        "INSERT INTO professional_config
         (id, title, first_name, last_name, vat_number, fiscal_code, tax_regime,
          albo_number, albo_region, address, city, province, zip_code, country,
          phone, pec_email, iban, coefficient, profession, is_psicoanalista,
          specialization, hide_quantity_in_invoice, initial_invoice_number, created_at, updated_at)
         VALUES (1, 'Dott.ssa', 'Maria', 'Rossi', '12345678903', 'RSSMRA80A41H501Y', '{profile_regime}',
          '1234', 'Lazio', 'Via Roma 1', 'Roma', 'RM', '00100', 'IT',
          '', '', '', 78.0, 'psicoterapeuta', 0, '', 0, 1, '2026-01-01', '2026-01-01')"
    ))
    .await
    .unwrap();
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

struct TestInvoice<'a> {
    number: &'a str,
    issue_year: i64,
    status: &'a str,
    paid_date: Option<&'a str>,
    total_net: f64,
    marca_da_bollo: bool,
    enpap: f64,
    tax: f64,
}

async fn insert_invoice(db: &DatabaseConnection, inv: TestInvoice<'_>) {
    use sea_orm::ConnectionTrait;

    let paid_sql = inv
        .paid_date
        .map_or_else(|| "NULL".to_string(), |d| format!("'{d}'"));
    let bollo_flag = i32::from(inv.marca_da_bollo);
    let bollo_eur = if inv.marca_da_bollo { 2.0 } else { 0.0 };
    let total_gross = inv.total_net + inv.tax + inv.enpap;
    let total_due = total_gross + bollo_eur;
    db.execute_unprepared(&format!(
        "INSERT INTO invoices
         (client_id, invoice_number, year, issue_date, status, payment_method, notes,
          apply_enpap, contributo_enpap, enpap_rate, tax_regime, ritenuta_acconto, marca_da_bollo,
          total_net, total_tax, total_gross, total_due, paid_date, hide_quantity, created_at, updated_at)
         VALUES (1, '{}', {}, '{}-06-15', '{}', 'bonifico', '',
          1, {}, 2.0, 'forfettario', 0.0, {bollo_flag},
          {}, {}, {total_gross}, {total_due}, {paid_sql}, 0, '2026-06-15', '2026-06-15')",
        inv.number, inv.issue_year, inv.issue_year, inv.status, inv.enpap, inv.total_net, inv.tax
    ))
    .await
    .unwrap();
}

#[tokio::test]
async fn ordinary_vat_proposal_respects_85k_and_100k_boundaries() {
    let clock_2027 = crate::test_support::FixedClock::at("2027-01-15 09:00:00");

    for (collected_net, bollo, expected_propose) in [
        (85_000.00, false, false),
        (84_998.00, true, false),
        (85_000.01, false, true),
        (84_998.01, true, true),
        (100_000.00, false, true),
        (99_998.00, true, true),
        (100_000.01, false, false),
    ] {
        let db = setup_db("forfettario").await;
        insert_invoice(
            &db,
            TestInvoice {
                number: "001",
                issue_year: 2026,
                status: "paid",
                paid_date: Some("2026-10-10"),
                total_net: collected_net,
                marca_da_bollo: bollo,
                enpap: 2_000.0,
                tax: 500.0,
            },
        )
        .await;

        let status = ordinary_vat_status(&db, &clock_2027).await.unwrap();
        assert_eq!(status.year, 2027);
        assert!(status.allowed);
        assert_eq!(
            status.should_propose, expected_propose,
            "net={collected_net}, bollo={bollo}"
        );
    }
}

#[tokio::test]
async fn ordinary_vat_proposal_is_off_in_2026_and_for_ordinario_profile() {
    let db_2026 = setup_db("forfettario").await;
    insert_invoice(
        &db_2026,
        TestInvoice {
            number: "001",
            issue_year: 2025,
            status: "paid",
            paid_date: Some("2025-11-01"),
            total_net: 90_000.0,
            marca_da_bollo: false,
            enpap: 0.0,
            tax: 0.0,
        },
    )
    .await;
    let status_2026 = ordinary_vat_status(
        &db_2026,
        &crate::test_support::FixedClock::at("2026-02-01 09:00:00"),
    )
    .await
    .unwrap();
    assert!(!status_2026.allowed);
    assert!(!status_2026.should_propose);

    let db_ord = setup_db("ordinario").await;
    insert_invoice(
        &db_ord,
        TestInvoice {
            number: "001",
            issue_year: 2026,
            status: "paid",
            paid_date: Some("2026-11-01"),
            total_net: 90_000.0,
            marca_da_bollo: false,
            enpap: 0.0,
            tax: 0.0,
        },
    )
    .await;
    let status_ord = ordinary_vat_status(
        &db_ord,
        &crate::test_support::FixedClock::at("2027-02-01 09:00:00"),
    )
    .await
    .unwrap();
    assert!(!status_ord.allowed);
    assert!(!status_ord.should_propose);
}

#[tokio::test]
async fn explicit_answer_even_negative_turns_off_the_proposal() {
    let db = setup_db("forfettario").await;
    insert_invoice(
        &db,
        TestInvoice {
            number: "001",
            issue_year: 2026,
            status: "paid",
            paid_date: Some("2026-11-01"),
            total_net: 90_000.0,
            marca_da_bollo: false,
            enpap: 0.0,
            tax: 0.0,
        },
    )
    .await;
    let clock = crate::test_support::FixedClock::at("2027-02-01 09:00:00");
    assert!(
        ordinary_vat_status(&db, &clock)
            .await
            .unwrap()
            .should_propose
    );

    vat_year_repository::upsert(&db, 2027, false).await.unwrap();
    let after_no = ordinary_vat_status(&db, &clock).await.unwrap();
    assert_eq!(after_no.confirmed, Some(false));
    assert!(!after_no.should_propose);

    vat_year_repository::upsert(&db, 2027, true).await.unwrap();
    let after_yes = ordinary_vat_status(&db, &clock).await.unwrap();
    assert_eq!(after_yes.confirmed, Some(true));
    assert!(!after_yes.should_propose);
}

#[tokio::test]
async fn collected_compensi_counts_only_paid_in_target_year_with_bollo_only() {
    let db = setup_db("forfettario").await;
    // Issued in 2025, paid in 2026: counts in 2026 (1000 + 2 bollo, ignores ENPAP & VAT).
    insert_invoice(
        &db,
        TestInvoice {
            number: "001",
            issue_year: 2025,
            status: "paid",
            paid_date: Some("2026-01-10"),
            total_net: 1_000.0,
            marca_da_bollo: true,
            enpap: 20.04,
            tax: 220.0,
        },
    )
    .await;
    // Issued and paid in 2026 without bollo: counts (500).
    insert_invoice(
        &db,
        TestInvoice {
            number: "002",
            issue_year: 2026,
            status: "paid",
            paid_date: Some("2026-05-10"),
            total_net: 500.0,
            marca_da_bollo: false,
            enpap: 10.0,
            tax: 0.0,
        },
    )
    .await;
    // Issued in 2026, paid in 2027: excluded from 2026.
    insert_invoice(
        &db,
        TestInvoice {
            number: "003",
            issue_year: 2026,
            status: "paid",
            paid_date: Some("2027-01-05"),
            total_net: 800.0,
            marca_da_bollo: true,
            enpap: 16.0,
            tax: 0.0,
        },
    )
    .await;
    // Issued in 2026, still unpaid: excluded.
    insert_invoice(
        &db,
        TestInvoice {
            number: "004",
            issue_year: 2026,
            status: "issued",
            paid_date: None,
            total_net: 900.0,
            marca_da_bollo: true,
            enpap: 18.0,
            tax: 0.0,
        },
    )
    .await;
    // Cancelled in 2026: excluded.
    insert_invoice(
        &db,
        TestInvoice {
            number: "005",
            issue_year: 2026,
            status: "cancelled",
            paid_date: Some("2026-06-01"),
            total_net: 700.0,
            marca_da_bollo: true,
            enpap: 14.0,
            tax: 0.0,
        },
    )
    .await;

    let clock = crate::test_support::FixedClock::at("2027-02-01 09:00:00");
    let status = ordinary_vat_status(&db, &clock).await.unwrap();
    assert_eq!(status.previous_year_collected, 1_502.0);
}

#[tokio::test]
async fn dashboard_exposes_collected_compensi_separately_from_net_revenue() {
    let db = setup_db("forfettario").await;
    // Paid in 2027 with bollo (issued in 2026): counts in 2027 collected_compensi (200 + 2), not in 2027 total_net_revenue.
    insert_invoice(
        &db,
        TestInvoice {
            number: "001",
            issue_year: 2026,
            status: "paid",
            paid_date: Some("2027-01-12"),
            total_net: 200.0,
            marca_da_bollo: true,
            enpap: 4.04,
            tax: 0.0,
        },
    )
    .await;
    // Issued and paid in 2027 with bollo: counts in both (300 + 2 collected, 300 net).
    insert_invoice(
        &db,
        TestInvoice {
            number: "002",
            issue_year: 2027,
            status: "paid",
            paid_date: Some("2027-03-10"),
            total_net: 300.0,
            marca_da_bollo: true,
            enpap: 12.08,
            tax: 0.0,
        },
    )
    .await;
    // Issued in 2027, still unpaid: excluded from collected_compensi, included in total_net_revenue (400).
    insert_invoice(
        &db,
        TestInvoice {
            number: "003",
            issue_year: 2027,
            status: "issued",
            paid_date: None,
            total_net: 400.0,
            marca_da_bollo: true,
            enpap: 16.08,
            tax: 0.0,
        },
    )
    .await;
    // Issued in 2027, paid in 2028: excluded from 2027 collected_compensi, included in 2027 total_net_revenue (500).
    insert_invoice(
        &db,
        TestInvoice {
            number: "004",
            issue_year: 2027,
            status: "paid",
            paid_date: Some("2028-01-05"),
            total_net: 500.0,
            marca_da_bollo: true,
            enpap: 20.08,
            tax: 0.0,
        },
    )
    .await;

    let dashboard = get(&db, 2027).await.unwrap();
    assert_eq!(dashboard.collected_compensi, 504.0);
    assert_eq!(dashboard.total_net_revenue, 1_200.0);
}
