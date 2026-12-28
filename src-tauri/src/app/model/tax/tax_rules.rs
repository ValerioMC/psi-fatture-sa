/// The rates and bases one invoice's totals are computed with.
#[derive(Debug, Clone, PartialEq)]
pub struct TaxRules {
    /// Percent in force on the issue date, whether or not ENPAP is charged.
    pub enpap_rate: f64,
    pub charges_enpap: bool,
    /// Percent; zero outside the ordinario regime.
    pub ritenuta_rate: f64,
    /// Whether the marca da bollo charged to the client concurs to the ENPAP base.
    pub enpap_includes_bollo: bool,
    /// Stamp duty amount in euro when the threshold is exceeded.
    pub bollo_amount: f64,
    /// Threshold in euro above which stamp duty applies on VAT-exempt invoices.
    pub bollo_threshold: f64,
    /// Whether ENPAP on net joins the comparison against `bollo_threshold`.
    pub bollo_threshold_includes_enpap: bool,
}
