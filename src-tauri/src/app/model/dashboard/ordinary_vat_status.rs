use serde::{Deserialize, Serialize};

/// Yearly state and proposal for applying ordinary VAT while staying in the forfettario income tax regime.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct OrdinaryVatStatus {
    pub year: i64,
    pub allowed: bool,
    pub previous_year_collected: f64,
    pub confirmed: Option<bool>,
    pub should_propose: bool,
}
