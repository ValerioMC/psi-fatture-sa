use super::*;

#[test]
fn parses_known_regimes_and_rejects_unknown_values() {
    assert_eq!(
        "forfettario".parse::<InvoiceRegime>().unwrap(),
        InvoiceRegime::Forfettario
    );
    assert_eq!(
        "forfettario_iva_ordinaria"
            .parse::<InvoiceRegime>()
            .unwrap(),
        InvoiceRegime::ForfettarioIvaOrdinaria
    );
    assert_eq!(
        InvoiceRegime::ForfettarioIvaOrdinaria.as_str(),
        "forfettario_iva_ordinaria"
    );
    assert_eq!(
        "ordinario".parse::<InvoiceRegime>().unwrap(),
        InvoiceRegime::Ordinario
    );
    assert!(matches!(
        "sconosciuto".parse::<InvoiceRegime>(),
        Err(AppError::Invalid(_))
    ));
    assert!(matches!(
        "".parse::<InvoiceRegime>(),
        Err(AppError::Invalid(_))
    ));
}

#[test]
fn round_trips_as_str_and_converts_from_profile_regime() {
    assert_eq!(
        InvoiceRegime::from(TaxRegime::Forfettario).as_str(),
        "forfettario"
    );
    assert_eq!(
        InvoiceRegime::from(TaxRegime::Ordinario).as_str(),
        "ordinario"
    );
}
