use sea_orm_migration::prelude::*;

pub struct Migration;

impl MigrationName for Migration {
    fn name(&self) -> &str {
        "m20250201_add_invoice_tax_regime"
    }
}

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        let db = manager.get_connection();
        db.execute_unprepared(UP_SQL).await?;
        Ok(())
    }

    async fn down(&self, _manager: &SchemaManager) -> Result<(), DbErr> {
        Ok(())
    }
}

/// Persists the regime each invoice was issued under, backfilled from the current profile
/// (or forfettario when no profile exists yet).
const UP_SQL: &str = "
ALTER TABLE invoices ADD COLUMN tax_regime TEXT NOT NULL DEFAULT 'forfettario';
UPDATE invoices
SET tax_regime = COALESCE(
    (SELECT tax_regime FROM professional_config WHERE id = 1),
    'forfettario'
);
";
