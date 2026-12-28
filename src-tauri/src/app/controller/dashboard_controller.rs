use tauri::State;

use crate::app::app_state::AppState;
use crate::app::common::AppError;
use crate::app::model::dashboard::{DashboardData, OrdinaryVatStatus};
use crate::app::service::dashboard_service;

#[tauri::command]
pub async fn get_dashboard(
    state: State<'_, AppState>,
    year: i64,
) -> Result<DashboardData, AppError> {
    dashboard_service::get(&state.db, year).await
}

#[tauri::command]
pub async fn get_ordinary_vat_status(
    state: State<'_, AppState>,
) -> Result<OrdinaryVatStatus, AppError> {
    dashboard_service::ordinary_vat_status(&state.db, state.clock.as_ref()).await
}
