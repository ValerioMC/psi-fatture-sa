use sea_orm::{ActiveModelTrait, ActiveValue::Set, ConnectionTrait, EntityTrait};

use crate::app::common::AppError;
use crate::app::entity::vat_year::{self, ActiveModel};

/// Returns the saved ordinary-VAT choice for `year`, or `None` when unanswered.
pub async fn find(
    db: &impl ConnectionTrait,
    year: i64,
) -> Result<Option<vat_year::Model>, AppError> {
    Ok(vat_year::Entity::find_by_id(year).one(db).await?)
}

/// True only when `year` has been explicitly confirmed for ordinary VAT.
pub async fn is_ordinary_vat(db: &impl ConnectionTrait, year: i64) -> Result<bool, AppError> {
    Ok(find(db, year)
        .await?
        .is_some_and(|row| row.ordinary_vat != 0))
}

/// Inserts or updates the ordinary-VAT choice for `year`.
pub async fn upsert(
    db: &impl ConnectionTrait,
    year: i64,
    ordinary_vat: bool,
) -> Result<vat_year::Model, AppError> {
    let active = ActiveModel {
        year: Set(year),
        ordinary_vat: Set(ordinary_vat as i32),
    };
    if find(db, year).await?.is_some() {
        Ok(active.update(db).await?)
    } else {
        Ok(active.insert(db).await?)
    }
}
