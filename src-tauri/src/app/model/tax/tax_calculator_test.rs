use super::*;

fn line(quantity: i64, unit_price: f64, vat_rate: f64) -> InvoiceLineData {
    InvoiceLineData {
        quantity,
        unit_price,
        vat_rate,
        amount_override: None,
    }
}

fn forfettario() -> TaxRules {
    rules_for(InvoiceRegime::Forfettario, true, 2026)
}

fn ordinario() -> TaxRules {
    rules_for(InvoiceRegime::Ordinario, true, 2026)
}

#[test]
fn forfettario_invoice_with_enpap_and_bollo() {
    let totals = calculate_invoice_totals(&[line(4, 70.0, 0.0)], &forfettario());
    assert_eq!(totals.total_net, 280.0);
    assert_eq!(totals.total_tax, 0.0);
    assert_eq!(totals.contributo_enpap, 5.64);
    assert_eq!(totals.ritenuta_acconto, 0.0);
    assert_eq!(totals.marca_da_bollo, 2.0);
    assert_eq!(totals.total_gross, 285.64);
    assert_eq!(totals.total_due, 287.64);
}

#[test]
fn ordinario_never_puts_bollo_in_enpap_base() {
    assert!(!ordinario().enpap_includes_bollo);
}

#[test]
fn enpap_is_zero_when_not_applied_but_the_rate_is_still_reported() {
    let rules = rules_for(InvoiceRegime::Forfettario, false, 2027);
    let totals = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &rules);
    assert_eq!(totals.contributo_enpap, 0.0);
    assert_eq!(totals.enpap_rate, 4.0);
    assert_eq!(totals.total_due, 102.0);
}

#[test]
fn the_rate_is_two_percent_until_2026_and_four_from_2027() {
    assert_eq!(
        rules_for(InvoiceRegime::Forfettario, true, 2026).enpap_rate,
        2.0
    );
    assert_eq!(
        rules_for(InvoiceRegime::Forfettario, true, 2027).enpap_rate,
        4.0
    );
}

#[test]
fn forfettario_invoice_of_2027_charges_four_percent_on_compenso_and_bollo() {
    let rules = rules_for(InvoiceRegime::Forfettario, true, 2027);
    let totals = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &rules);
    assert_eq!(totals.contributo_enpap, 4.08);
    assert_eq!(totals.enpap_rate, 4.0);
    assert_eq!(totals.total_due, 106.08);
}

#[test]
fn ordinario_invoice_of_2027_charges_four_percent_on_compenso_only() {
    let rules = rules_for(InvoiceRegime::Ordinario, true, 2027);
    let totals = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &rules);
    assert_eq!(totals.contributo_enpap, 4.0);
}

#[test]
fn no_bollo_below_threshold() {
    let totals = calculate_invoice_totals(&[line(1, 77.47, 0.0)], &forfettario());
    assert_eq!(totals.marca_da_bollo, 0.0);
}

#[test]
fn bollo_threshold_counts_enpap_from_2027_in_forfettario() {
    let rules = rules_for(InvoiceRegime::Forfettario, true, 2027);
    let totals = calculate_invoice_totals(&[line(1, 75.0, 0.0)], &rules);
    assert_eq!(totals.marca_da_bollo, 2.0);
    assert_eq!(totals.contributo_enpap, 3.08);
    assert_eq!(totals.total_due, 80.08);
}

#[test]
fn bollo_threshold_in_2027_stays_on_net_when_enpap_is_not_charged() {
    let rules = rules_for(InvoiceRegime::Forfettario, false, 2027);
    let totals = calculate_invoice_totals(&[line(1, 75.0, 0.0)], &rules);
    assert_eq!(totals.marca_da_bollo, 0.0);
    assert_eq!(totals.contributo_enpap, 0.0);
    assert_eq!(totals.total_due, 75.0);
}

#[test]
fn bollo_threshold_in_2026_ignores_enpap_and_triggers_above_77_47() {
    let below = calculate_invoice_totals(&[line(1, 76.0, 0.0)], &forfettario());
    assert_eq!(below.marca_da_bollo, 0.0);

    let above = calculate_invoice_totals(&[line(1, 78.0, 0.0)], &forfettario());
    assert_eq!(above.marca_da_bollo, 2.0);
}

#[test]
fn no_bollo_when_vat_applies() {
    let totals = calculate_invoice_totals(&[line(1, 100.0, 22.0)], &forfettario());
    assert_eq!(totals.total_tax, 22.0);
    assert_eq!(totals.marca_da_bollo, 0.0);
}

#[test]
fn bollo_applies_to_exempt_invoice_in_ordinario_regime() {
    let totals = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &ordinario());
    assert_eq!(totals.marca_da_bollo, 2.0);
}

#[test]
fn ordinario_enpap_on_compenso_and_ritenuta_on_net_plus_enpap() {
    let totals = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &ordinario());
    assert_eq!(totals.contributo_enpap, 2.0);
    assert_eq!(totals.ritenuta_acconto, 20.4);
    assert_eq!(totals.total_due, 83.6);
}

#[test]
fn ritenuta_rate_is_zero_for_forfettario() {
    let fiscal = FiscalYearRules::for_year(2026);
    assert_eq!(
        ritenuta_rate_for_regime(InvoiceRegime::Forfettario, &fiscal),
        0.0
    );
    assert_eq!(
        ritenuta_rate_for_regime(InvoiceRegime::ForfettarioIvaOrdinaria, &fiscal),
        0.0
    );
    assert_eq!(
        ritenuta_rate_for_regime(InvoiceRegime::Ordinario, &fiscal),
        fiscal.ritenuta_rate
    );
}

#[test]
fn forfettario_iva_ordinaria_matches_forfettario_totals_without_withholding() {
    let rules = rules_for(InvoiceRegime::ForfettarioIvaOrdinaria, true, 2027);
    assert!(rules.enpap_includes_bollo);
    assert_eq!(rules.ritenuta_rate, 0.0);

    let exempt = calculate_invoice_totals(&[line(1, 100.0, 0.0)], &rules);
    assert_eq!(exempt.marca_da_bollo, 2.0);
    assert_eq!(exempt.contributo_enpap, 4.08);
    assert_eq!(exempt.ritenuta_acconto, 0.0);
    assert_eq!(exempt.total_due, 106.08);

    let taxed = calculate_invoice_totals(&[line(1, 100.0, 22.0)], &rules);
    assert_eq!(taxed.total_tax, 22.0);
    assert_eq!(taxed.marca_da_bollo, 0.0);
    assert_eq!(taxed.contributo_enpap, 4.0);
    assert_eq!(taxed.ritenuta_acconto, 0.0);
    assert_eq!(taxed.total_due, 126.0);
}

#[test]
fn empty_lines_produce_zero_totals() {
    let totals = calculate_invoice_totals(&[], &forfettario());
    assert_eq!(totals.total_net, 0.0);
    assert_eq!(totals.total_due, 0.0);
    assert_eq!(totals.marca_da_bollo, 0.0);
}

#[test]
fn per_line_rounding_matches_stored_line_totals() {
    // 3 × 33.335 rounds per line first (100.01), not 100.005 → 100.0
    let rules = rules_for(InvoiceRegime::Forfettario, false, 2026);
    let totals = calculate_invoice_totals(&[line(3, 33.335, 0.0)], &rules);
    assert_eq!(totals.total_net, 100.01);
}

#[test]
fn amount_override_replaces_quantity_times_price() {
    let package = InvoiceLineData {
        amount_override: Some(250.0),
        ..line(4, 70.0, 0.0)
    };
    let totals = calculate_invoice_totals(&[package], &forfettario());
    assert_eq!(totals.total_net, 250.0);
    assert_eq!(totals.contributo_enpap, 5.04);
    assert_eq!(totals.total_due, 257.04);
}

#[test]
fn amount_override_of_zero_is_kept() {
    let free = InvoiceLineData {
        amount_override: Some(0.0),
        ..line(1, 70.0, 0.0)
    };
    assert_eq!(free.net_amount(), 0.0);
}
