use tauri::State;

use crate::app::app_state::AppState;
use crate::app::common::AppError;
use crate::app::model::config::{ProfessionalConfig, UpsertConfigInput, VatYear};
use crate::app::service::config::{config_service, vat_year_service};

#[tauri::command]
pub async fn get_config(
    state: State<'_, AppState>,
) -> Result<Option<ProfessionalConfig>, AppError> {
    config_service::get(&state.db).await
}

/// Inserts or updates the professional config (singleton, id=1).
#[tauri::command]
pub async fn upsert_config(
    state: State<'_, AppState>,
    input: UpsertConfigInput,
) -> Result<ProfessionalConfig, AppError> {
    config_service::upsert(&state.db, state.clock.as_ref(), input).await
}

#[tauri::command]
pub async fn get_vat_year(
    state: State<'_, AppState>,
    year: i64,
) -> Result<Option<VatYear>, AppError> {
    vat_year_service::get(&state.db, year).await
}

#[tauri::command]
pub async fn set_vat_year(
    state: State<'_, AppState>,
    year: i64,
    ordinary_vat: bool,
) -> Result<VatYear, AppError> {
    vat_year_service::set(&state.db, year, ordinary_vat).await
}
