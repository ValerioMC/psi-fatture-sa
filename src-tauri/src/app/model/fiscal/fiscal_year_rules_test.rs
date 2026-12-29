use super::*;

#[test]
fn table_is_sorted_by_ascending_start_year() {
    for pair in RULES_TABLE.windows(2) {
        assert!(pair[0].from_year < pair[1].from_year);
    }
}

#[test]
fn selects_latest_entry_not_after_requested_year() {
    assert_eq!(FiscalYearRules::for_year(2025).from_year, 2025);
    assert_eq!(FiscalYearRules::for_year(2025).enpap_rate, 2.0);
    assert!(!FiscalYearRules::for_year(2025).bollo_threshold_includes_enpap);

    assert_eq!(FiscalYearRules::for_year(2026).from_year, 2025);
    assert_eq!(FiscalYearRules::for_year(2026).enpap_rate, 2.0);
    assert!(!FiscalYearRules::for_year(2026).bollo_threshold_includes_enpap);
    assert!(!FiscalYearRules::for_year(2026).forfettario_ordinary_vat_allowed);
    assert!(!FiscalYearRules::for_year(2026).forfettario_threshold_on_collected);
    assert!(FiscalYearRules::for_year(2026)
        .forfettario_note
        .contains("L. n. 190 del 2014"));
    assert!(FiscalYearRules::for_year(2026)
        .exempt_note
        .contains("DPR 633/72"));
    assert_eq!(
        FiscalYearRules::for_year(2026).forfettario_income_threshold,
        85_000.0
    );
    assert_eq!(
        FiscalYearRules::for_year(2026).forfettario_hard_threshold,
        100_000.0
    );

    assert_eq!(FiscalYearRules::for_year(2027).from_year, 2027);
    assert_eq!(FiscalYearRules::for_year(2027).enpap_rate, 4.0);
    assert!(FiscalYearRules::for_year(2027).bollo_threshold_includes_enpap);
    assert!(FiscalYearRules::for_year(2027).forfettario_ordinary_vat_allowed);
    assert!(FiscalYearRules::for_year(2027).forfettario_threshold_on_collected);
    assert!(FiscalYearRules::for_year(2027)
        .forfettario_note
        .contains("art. 157 del D.Lgs. 19 gennaio 2026, n. 10"));
    assert!(FiscalYearRules::for_year(2027)
        .exempt_note
        .contains("art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10"));
    assert_eq!(
        FiscalYearRules::for_year(2027).forfettario_income_threshold,
        100_000.0
    );
    assert_eq!(
        FiscalYearRules::for_year(2027).forfettario_hard_threshold,
        115_000.0
    );

    assert_eq!(FiscalYearRules::for_year(2028).from_year, 2027);
    assert_eq!(FiscalYearRules::for_year(2028).enpap_rate, 4.0);
    assert!(FiscalYearRules::for_year(2028).bollo_threshold_includes_enpap);
}

#[test]
fn years_before_first_entry_fall_back_to_the_first() {
    assert_eq!(FiscalYearRules::for_year(2020), RULES_TABLE[0]);
    assert_eq!(FiscalYearRules::for_year(2024), RULES_TABLE[0]);
}
