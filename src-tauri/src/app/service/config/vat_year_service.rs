use sea_orm::DatabaseConnection;

use crate::app::common::AppError;
use crate::app::entity::vat_year;
use crate::app::model::config::VatYear;
use crate::app::model::fiscal::FiscalYearRules;
use crate::app::repository::config::vat_year_repository;

/// Returns the saved ordinary-VAT choice for `year`, or `None` when unanswered.
pub async fn get(db: &DatabaseConnection, year: i64) -> Result<Option<VatYear>, AppError> {
    Ok(vat_year_repository::find(db, year).await?.map(into_domain))
}

/// Confirms or declines ordinary VAT for `year`, refusing years whose rules do not allow it.
pub async fn set(
    db: &DatabaseConnection,
    year: i64,
    ordinary_vat: bool,
) -> Result<VatYear, AppError> {
    ensure_ordinary_vat_year_allowed(year)?;
    let row = vat_year_repository::upsert(db, year, ordinary_vat).await?;
    Ok(into_domain(row))
}

/// Rejects years whose fiscal rules do not provide forfettario with ordinary VAT.
pub fn ensure_ordinary_vat_year_allowed(year: i64) -> Result<(), AppError> {
    if !FiscalYearRules::for_year(year).forfettario_ordinary_vat_allowed {
        return Err(AppError::Invalid(format!(
            "L'IVA ordinaria nel regime forfettario non è prevista per il {year}"
        )));
    }
    Ok(())
}

fn into_domain(row: vat_year::Model) -> VatYear {
    VatYear {
        year: row.year,
        ordinary_vat: row.ordinary_vat != 0,
    }
}

#[cfg(test)]
#[path = "vat_year_service_test.rs"]
mod tests;
