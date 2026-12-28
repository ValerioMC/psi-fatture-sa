#![allow(clippy::module_inception)]

mod app;
mod migration;
#[cfg(test)]
mod test_support;

use std::sync::Arc;

use tauri::Manager;

use app::app_state::AppState;
use app::common::SystemClock;
use app::controller::{
    appointment_controller::*, backup_controller::*, client_controller::*, config_controller::*,
    dashboard_controller::*, email_controller::*, fiscal_controller::*,
    invoice_change_controller::*, invoice_controller::*, pdf_controller::*, service_controller::*,
    terms_controller::*, ts::ts_controller::*, update_controller::*,
};
use app::repository::email::LettreMailGateway;
use app::repository::secret::{EncryptedFileSecretStore, OsMachineId, SecretStore};
use app::repository::ts::sistema_ts::{HttpSistemaTsGateway, SistemaTsGateway};
use app::repository::update::{DiskImageInstaller, GithubReleaseGateway, ReleaseGateway};
use app::service::backup::{apply_staged_restore, RotatingBackups};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let state = build_app_state();

    tauri::Builder::default()
        .manage(state)
        .setup(|app| {
            spawn_workers(app.handle());
            Ok(())
        })
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            print_current_page,
            get_config,
            upsert_config,
            get_vat_year,
            set_vat_year,
            list_clients,
            get_client,
            create_client,
            update_client,
            delete_client,
            list_services,
            create_service,
            update_service,
            delete_service,
            list_invoices,
            get_invoice,
            create_invoice,
            update_invoice,
            delete_invoice,
            get_next_invoice_number,
            preview_monthly_invoices,
            generate_monthly_invoices,
            bulk_update_invoice_status,
            list_appointments,
            create_appointment,
            create_recurring_appointments,
            update_appointment,
            delete_appointment,
            get_dashboard,
            get_ordinary_vat_status,
            get_ts_credentials_status,
            save_ts_pincode,
            delete_ts_pincode,
            save_ts_password,
            delete_ts_password,
            get_ts_environments,
            get_ts_settings,
            update_ts_settings,
            check_ts_connection,
            list_ts_submissions,
            enqueue_ts_submission,
            enqueue_ts_replacement,
            export_backup,
            get_backup_file_name,
            get_backup_overview,
            create_backup,
            reveal_backups_folder,
            restore_backup,
            get_app_version,
            check_for_update,
            install_update,
            preview_invoice_totals,
            is_ts_invoice_out_of_date,
            enqueue_ts_cancellation,
            withdraw_ts_submission,
            dispatch_ts_queue,
            query_ts_invoice,
            get_ts_monthly_report,
            get_email_providers,
            get_email_account,
            update_email_account,
            get_email_credentials_status,
            save_email_password,
            delete_email_password,
            check_email_connection,
            get_email_template,
            update_email_template,
            reset_email_template,
            get_email_placeholders,
            preview_email_template,
            prepare_invoice_email,
            send_invoice_email,
            send_prepared_invoice_email,
            list_invoice_emails,
            open_invoice_pdf,
            save_invoice_pdf,
            get_invoice_pdf_name,
            get_terms_acceptance,
            accept_terms,
            get_fiscal_year_rules,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

/// Opens the archive and builds every gateway the commands share. A failure here stops the app.
fn build_app_state() -> AppState {
    if let Err(error) = apply_staged_restore(&app::db::connection::db_path()) {
        log::error!(target: "backup", error:% = error; "staged restore not applied");
    }
    let db = tauri::async_runtime::block_on(app::db::connection::init_db())
        .expect("Failed to initialize database");
    let secrets: Arc<dyn SecretStore> = Arc::new(EncryptedFileSecretStore::new(
        app::db::connection::secrets_path(),
        Box::new(OsMachineId::default()),
    ));
    let ts_gateway: Arc<dyn SistemaTsGateway> =
        Arc::new(HttpSistemaTsGateway::new().expect("Failed to load the Sistema TS certificates"));
    let backups = Arc::new(RotatingBackups::new(
        app::db::connection::db_path(),
        app::db::connection::backups_dir(),
    ));
    let release_gateway: Arc<dyn ReleaseGateway> = Arc::new(
        GithubReleaseGateway::new(env!("CARGO_PKG_VERSION"))
            .expect("Failed to build the release check client"),
    );
    AppState {
        db,
        clock: Arc::new(SystemClock),
        secrets,
        ts_gateway,
        mail_gateway: Arc::new(LettreMailGateway),
        backups,
        release_gateway,
        bundle_installer: Arc::new(DiskImageInstaller),
    }
}

/// The background work: the Sistema TS queue and the daily backup.
fn spawn_workers(handle: &tauri::AppHandle) {
    let state = handle.state::<AppState>();
    app::scheduler::ts_worker::spawn(
        handle.clone(),
        state.db.clone(),
        state.clock.clone(),
        state.secrets.clone(),
        state.ts_gateway.clone(),
    );
    app::scheduler::backup_worker::spawn(
        state.db.clone(),
        state.clock.clone(),
        state.backups.clone(),
    );
}
