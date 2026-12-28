use sea_orm_migration::prelude::*;

pub struct Migration;

impl MigrationName for Migration {
    fn name(&self) -> &str {
        "m20250301_add_vat_years"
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

/// Records the user's yearly confirmation for applying ordinary VAT under forfettario.
const UP_SQL: &str = "
CREATE TABLE IF NOT EXISTS vat_years (
    year INTEGER PRIMARY KEY,
    ordinary_vat INTEGER NOT NULL
);
";
