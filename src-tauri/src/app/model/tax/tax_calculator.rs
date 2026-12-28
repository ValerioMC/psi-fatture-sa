//! Italian tax calculation logic for PSI Fatture SA.
//!
//! Handles forfettario and ordinario regimes, ENPAP, ritenuta d'acconto,
//! and marca da bollo.

use crate::app::model::config::InvoiceRegime;
use crate::app::model::fiscal::FiscalYearRules;
use crate::app::model::tax::{round_cents, InvoiceLineData, InvoiceTotals, TaxRules};

/// Returns the ritenuta d'acconto rate (percent) for the given invoice regime and year rules.
pub fn ritenuta_rate_for_regime(regime: InvoiceRegime, fiscal: &FiscalYearRules) -> f64 {
    match regime {
        InvoiceRegime::Ordinario => fiscal.ritenuta_rate,
        InvoiceRegime::Forfettario | InvoiceRegime::ForfettarioIvaOrdinaria => 0.0,
    }
}

/// The rules an invoice issued in `issue_year` is taxed with. In forfettario (with or without
/// ordinary VAT) the bollo is compenso (Interpello AdE) and joins the ENPAP base; in ordinario it never does.
pub fn rules_for(regime: InvoiceRegime, apply_enpap: bool, issue_year: i64) -> TaxRules {
    let fiscal = FiscalYearRules::for_year(issue_year);
    TaxRules {
        enpap_rate: fiscal.enpap_rate,
        charges_enpap: apply_enpap,
        ritenuta_rate: ritenuta_rate_for_regime(regime, &fiscal),
        enpap_includes_bollo: matches!(
            regime,
            InvoiceRegime::Forfettario | InvoiceRegime::ForfettarioIvaOrdinaria
        ),
        bollo_amount: fiscal.bollo_amount,
        bollo_threshold: fiscal.bollo_threshold,
        bollo_threshold_includes_enpap: fiscal.bollo_threshold_includes_enpap,
    }
}

/// Calculates all invoice totals based on lines and rules.
///
/// Marca da bollo applies to VAT-exempt invoices above the year's threshold
/// regardless of regime, as is the case for exempt healthcare services.
pub fn calculate_invoice_totals(lines: &[InvoiceLineData], rules: &TaxRules) -> InvoiceTotals {
    let (total_net, total_tax) = lines.iter().fold((0.0, 0.0), |(net, tax), line| {
        (net + line.net_amount(), tax + line.vat_amount())
    });

    let marca_da_bollo = marca_da_bollo_due(total_net, total_tax, rules);

    let enpap_base = if rules.enpap_includes_bollo {
        total_net + marca_da_bollo
    } else {
        total_net
    };
    let contributo_enpap = if rules.charges_enpap {
        round_cents(enpap_base * rules.enpap_rate / 100.0)
    } else {
        0.0
    };
    let total_gross = total_net + total_tax + contributo_enpap;
    let ritenuta_acconto =
        round_cents((total_net + contributo_enpap) * rules.ritenuta_rate / 100.0);

    let total_due = total_gross - ritenuta_acconto + marca_da_bollo;

    InvoiceTotals {
        total_net: round_cents(total_net),
        total_tax: round_cents(total_tax),
        contributo_enpap,
        enpap_rate: rules.enpap_rate,
        ritenuta_acconto,
        marca_da_bollo,
        total_gross: round_cents(total_gross),
        total_due: round_cents(total_due),
    }
}

fn marca_da_bollo_due(total_net: f64, total_tax: f64, rules: &TaxRules) -> f64 {
    if total_tax != 0.0 {
        return 0.0;
    }
    let enpap_for_threshold = if rules.bollo_threshold_includes_enpap && rules.charges_enpap {
        round_cents(total_net * rules.enpap_rate / 100.0)
    } else {
        0.0
    };
    if total_net + enpap_for_threshold > rules.bollo_threshold {
        rules.bollo_amount
    } else {
        0.0
    }
}

#[cfg(test)]
#[path = "tax_calculator_test.rs"]
mod tests;
