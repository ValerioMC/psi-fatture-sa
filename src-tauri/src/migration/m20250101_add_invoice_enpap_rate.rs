use sea_orm_migration::prelude::*;

pub struct Migration;

impl MigrationName for Migration {
    fn name(&self) -> &str {
        "m20250101_add_invoice_enpap_rate"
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

/// Every invoice saved before the ENPAP reform of 2027 was charged at 2%.
const UP_SQL: &str = "
ALTER TABLE invoices ADD COLUMN enpap_rate REAL NOT NULL DEFAULT 2.0;
";
