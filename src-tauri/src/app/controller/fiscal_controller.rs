use crate::app::model::fiscal::FiscalYearRules;

/// The fiscal rules in force for a calendar year.
#[tauri::command]
pub fn get_fiscal_year_rules(year: i64) -> FiscalYearRules {
    FiscalYearRules::for_year(year)
}
