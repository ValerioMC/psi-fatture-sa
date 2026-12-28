use crate::app::model::config::InvoiceRegime;
use crate::app::model::fiscal::FiscalYearRules;
use crate::app::service::support::italian_format;

use super::InvoiceDocument;

/// The fiscal wording the invoice's own regime and totals call for, as the print view writes it:
/// the forfettario and ENPAP sentences share a paragraph when both apply.
pub fn legal_notes(document: &InvoiceDocument) -> Vec<String> {
    let invoice = &document.invoice;
    let rules = FiscalYearRules::for_year(invoice.year);
    let forfettario = invoice.tax_regime == InvoiceRegime::Forfettario;
    let enpap = (invoice.apply_enpap && invoice.contributo_enpap > 0.0).then(|| {
        format!(
            "Contributo integrativo ENPAP {} ({}) addebitato al cliente ai sensi dell'art. 8, L. 21/86.",
            italian_format::percent(invoice.enpap_rate),
            italian_format::currency(invoice.contributo_enpap)
        )
    });

    let mut notes = Vec::new();
    match (forfettario, enpap) {
        (true, Some(enpap)) => notes.push(format!("{} {enpap}", rules.forfettario_note)),
        (true, None) => notes.push(rules.forfettario_note.to_string()),
        (false, Some(enpap)) => notes.push(enpap),
        (false, None) => {}
    }
    if !forfettario && invoice.total_tax <= 0.0 {
        notes.push(rules.exempt_note.to_string());
    }
    if invoice.ritenuta_acconto > 0.0 {
        notes.push(format!(
            "Si richiede di operare una ritenuta d'acconto del {} pari a {}.",
            italian_format::percent(rules.ritenuta_rate),
            italian_format::currency(invoice.ritenuta_acconto)
        ));
    }
    notes
}

#[cfg(test)]
#[path = "invoice_legal_notes_test.rs"]
mod tests;
