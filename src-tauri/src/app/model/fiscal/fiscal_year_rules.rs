use serde::Serialize;

use super::IrpefBracket;

const FORFETTARIO_NOTE_UNTIL_2026: &str = "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 1, commi da 54 a 89, L. n. 190 del 2014 e modificato dalla L.n. 208 del 2015 e dalla L.n. 145 del 2018 – Regime Forfettario. Imposta non dovuta.";
const EXEMPT_NOTE_UNTIL_2026: &str =
    "Operazione esente da IVA ai sensi dell'art. 10, n. 18, DPR 633/72.";
const FORFETTARIO_NOTE_FROM_2027: &str = "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 157 del D.Lgs. 19 gennaio 2026, n. 10 e degli artt. da 232 a 243 del D.Lgs. 19 giugno 2026, n. 117 – Regime Forfettario. Imposta non dovuta.";
const EXEMPT_NOTE_FROM_2027: &str =
    "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.";

const IRPEF_BRACKETS: &[IrpefBracket] = &[
    IrpefBracket {
        lower: 0.0,
        upper: Some(28_000.0),
        rate: 0.23,
    },
    IrpefBracket {
        lower: 28_000.0,
        upper: Some(50_000.0),
        rate: 0.35,
    },
    IrpefBracket {
        lower: 50_000.0,
        upper: None,
        rate: 0.43,
    },
];

/// Fiscal parameters that vary by calendar year, ordered by ascending `from_year`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct FiscalYearRules {
    /// First calendar year these parameters apply from.
    pub from_year: i64,
    /// ENPAP integrative contribution rate (percent).
    pub enpap_rate: f64,
    /// Ritenuta d'acconto rate (percent) in the ordinario regime.
    pub ritenuta_rate: f64,
    /// Stamp duty (marca da bollo) amount in euro.
    pub bollo_amount: f64,
    /// Threshold in euro above which stamp duty applies on VAT-exempt invoices.
    pub bollo_threshold: f64,
    /// Whether the ENPAP contribution (on net) counts toward `bollo_threshold`.
    pub bollo_threshold_includes_enpap: bool,
    /// Annual compensi threshold for remaining in the forfettario VAT franchise.
    pub forfettario_threshold: f64,
    /// Annual compensi threshold for remaining in the forfettario income tax regime.
    pub forfettario_income_threshold: f64,
    /// Immediate exit threshold for the forfettario regime.
    pub forfettario_hard_threshold: f64,
    /// Whether forfettario taxpayers can confirm ordinary VAT for this year.
    pub forfettario_ordinary_vat_allowed: bool,
    /// Whether the forfettario threshold is measured on collected compensi (true) or invoiced net (false).
    pub forfettario_threshold_on_collected: bool,
    /// Legal sentence printed on forfettario invoices.
    pub forfettario_note: &'static str,
    /// Legal sentence printed on VAT-exempt invoices outside forfettario.
    pub exempt_note: &'static str,
    /// INPS Gestione Separata rate used for the annual tax estimate.
    pub inps_rate: f64,
    /// Progressive IRPEF brackets used for the ordinario tax estimate.
    pub irpef_brackets: &'static [IrpefBracket],
    /// Regional IRPEF surcharge rate for the ordinario tax estimate.
    pub addizionale_regionale_rate: f64,
    /// Municipal IRPEF surcharge rate for the ordinario tax estimate.
    pub addizionale_comunale_rate: f64,
    /// Reduced forfettario substitute tax rate (percent) for the first five years.
    pub forfettario_tax_rate_reduced: f64,
    /// Standard forfettario substitute tax rate (percent).
    pub forfettario_tax_rate_standard: f64,
}

const RULES_2025: FiscalYearRules = FiscalYearRules {
    from_year: 2025,
    enpap_rate: 2.0,
    ritenuta_rate: 20.0,
    bollo_amount: 2.0,
    bollo_threshold: 77.47,
    bollo_threshold_includes_enpap: false,
    forfettario_threshold: 85_000.0,
    forfettario_income_threshold: 85_000.0,
    forfettario_hard_threshold: 100_000.0,
    forfettario_ordinary_vat_allowed: false,
    forfettario_threshold_on_collected: false,
    forfettario_note: FORFETTARIO_NOTE_UNTIL_2026,
    exempt_note: EXEMPT_NOTE_UNTIL_2026,
    inps_rate: 0.2607,
    irpef_brackets: IRPEF_BRACKETS,
    addizionale_regionale_rate: 0.0173,
    addizionale_comunale_rate: 0.008,
    forfettario_tax_rate_reduced: 5.0,
    forfettario_tax_rate_standard: 15.0,
};

const RULES_2027: FiscalYearRules = FiscalYearRules {
    from_year: 2027,
    enpap_rate: 4.0,
    bollo_threshold_includes_enpap: true,
    forfettario_income_threshold: 100_000.0,
    forfettario_hard_threshold: 115_000.0,
    forfettario_ordinary_vat_allowed: true,
    forfettario_threshold_on_collected: true,
    forfettario_note: FORFETTARIO_NOTE_FROM_2027,
    exempt_note: EXEMPT_NOTE_FROM_2027,
    ..RULES_2025
};

const RULES_TABLE: &[FiscalYearRules] = &[RULES_2025, RULES_2027];

impl FiscalYearRules {
    /// Returns the last entry whose `from_year <= year`, or the earliest entry for earlier years.
    pub fn for_year(year: i64) -> Self {
        RULES_TABLE
            .iter()
            .rfind(|entry| entry.from_year <= year)
            .copied()
            .unwrap_or(RULES_TABLE[0])
    }
}

#[cfg(test)]
#[path = "fiscal_year_rules_test.rs"]
mod tests;
