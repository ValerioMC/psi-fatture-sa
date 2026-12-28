use serde::{Deserialize, Serialize};

/// Whether ordinary VAT is confirmed for a forfettario taxpayer in a given calendar year.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct VatYear {
    pub year: i64,
    pub ordinary_vat: bool,
}
