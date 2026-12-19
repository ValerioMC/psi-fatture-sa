use sea_orm_migration::prelude::*;

pub struct Migration;

impl MigrationName for Migration {
    fn name(&self) -> &str {
        "m20241201_drop_enpap_excludes_bollo"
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

/// The bollo always concurs to the ENPAP base in forfettario, so the profile no longer chooses.
const UP_SQL: &str = "
ALTER TABLE professional_config DROP COLUMN enpap_excludes_bollo;
";
