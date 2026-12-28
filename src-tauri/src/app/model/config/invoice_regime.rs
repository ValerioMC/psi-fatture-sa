use std::str::FromStr;

use serde::{Deserialize, Serialize};

use crate::app::common::AppError;

use super::TaxRegime;

/// The tax regime an invoice was issued under, stored on the invoice itself.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum InvoiceRegime {
    Forfettario,
    ForfettarioIvaOrdinaria,
    Ordinario,
}

impl InvoiceRegime {
    pub fn as_str(&self) -> &'static str {
        match self {
            InvoiceRegime::Forfettario => "forfettario",
            InvoiceRegime::ForfettarioIvaOrdinaria => "forfettario_iva_ordinaria",
            InvoiceRegime::Ordinario => "ordinario",
        }
    }
}

impl From<&TaxRegime> for InvoiceRegime {
    fn from(regime: &TaxRegime) -> Self {
        match regime {
            TaxRegime::Forfettario => InvoiceRegime::Forfettario,
            TaxRegime::Ordinario => InvoiceRegime::Ordinario,
        }
    }
}

impl From<TaxRegime> for InvoiceRegime {
    fn from(regime: TaxRegime) -> Self {
        Self::from(&regime)
    }
}

impl FromStr for InvoiceRegime {
    type Err = AppError;

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        match value {
            "forfettario" => Ok(InvoiceRegime::Forfettario),
            "forfettario_iva_ordinaria" => Ok(InvoiceRegime::ForfettarioIvaOrdinaria),
            "ordinario" => Ok(InvoiceRegime::Ordinario),
            other => Err(AppError::Invalid(format!(
                "Regime fiscale della fattura non riconosciuto: {other}"
            ))),
        }
    }
}

#[cfg(test)]
#[path = "invoice_regime_test.rs"]
mod tests;
