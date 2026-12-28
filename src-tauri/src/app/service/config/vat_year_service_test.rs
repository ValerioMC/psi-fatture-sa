use super::*;
use crate::test_support::empty_database;

#[test]
fn rejects_years_before_ordinary_vat_is_allowed() {
    assert!(matches!(
        ensure_ordinary_vat_year_allowed(2025),
        Err(AppError::Invalid(_))
    ));
    assert!(matches!(
        ensure_ordinary_vat_year_allowed(2026),
        Err(AppError::Invalid(_))
    ));
    assert!(ensure_ordinary_vat_year_allowed(2027).is_ok());
    assert!(ensure_ordinary_vat_year_allowed(2028).is_ok());
}

#[tokio::test]
async fn set_refuses_2026_and_persists_allowed_years() {
    let db = empty_database::setup().await;

    assert!(matches!(
        set(&db, 2026, true).await,
        Err(AppError::Invalid(_))
    ));
    assert!(matches!(
        set(&db, 2026, false).await,
        Err(AppError::Invalid(_))
    ));
    assert_eq!(get(&db, 2026).await.unwrap(), None);

    let confirmed = set(&db, 2027, true).await.unwrap();
    assert_eq!(
        confirmed,
        VatYear {
            year: 2027,
            ordinary_vat: true,
        }
    );
    assert_eq!(get(&db, 2027).await.unwrap(), Some(confirmed));

    let declined = set(&db, 2027, false).await.unwrap();
    assert_eq!(
        declined,
        VatYear {
            year: 2027,
            ordinary_vat: false,
        }
    );
    assert_eq!(get(&db, 2027).await.unwrap(), Some(declined));
}
