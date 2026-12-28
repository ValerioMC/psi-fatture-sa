use super::*;
use crate::app::model::client::{Client, ClientType};
use crate::app::model::config::{Profession, ProfessionalConfig, TaxRegime};
use crate::app::model::invoice::{Invoice, InvoiceStatus, PaymentMethod};

fn document(year: i64, regime: InvoiceRegime) -> InvoiceDocument {
    InvoiceDocument {
        invoice: Invoice {
            id: 1,
            client_id: 1,
            client_name: "Anna Bianchi".into(),
            invoice_number: "1".into(),
            year,
            issue_date: format!("{year}-03-20"),
            due_date: None,
            status: InvoiceStatus::Issued,
            payment_method: PaymentMethod::Bonifico,
            notes: String::new(),
            apply_enpap: false,
            contributo_enpap: 0.0,
            enpap_rate: FiscalYearRules::for_year(year).enpap_rate,
            tax_regime: regime,
            ritenuta_acconto: 0.0,
            marca_da_bollo: true,
            total_net: 100.0,
            total_tax: 0.0,
            total_gross: 100.0,
            total_due: 102.0,
            paid_date: None,
            hide_quantity: false,
            lines: Vec::new(),
            created_at: String::new(),
            updated_at: String::new(),
        },
        client: Client {
            id: 1,
            client_type: ClientType::PersonaFisica,
            first_name: "Anna".into(),
            last_name: "Bianchi".into(),
            birth_date: None,
            gender: None,
            fiscal_code: "BNCNNA80A41H501U".into(),
            vat_number: None,
            address: "Via Roma 1".into(),
            city: "Milano".into(),
            province: "MI".into(),
            zip_code: "20100".into(),
            email: None,
            phone: String::new(),
            notes: None,
            sts_authorization: true,
            hide_quantity_in_invoice: None,
            created_at: String::new(),
            updated_at: String::new(),
        },
        config: ProfessionalConfig {
            id: 1,
            title: "Dott.ssa".into(),
            first_name: "Maria".into(),
            last_name: "Demo".into(),
            vat_number: "12345678903".into(),
            fiscal_code: "DMEMRA80A41H501X".into(),
            tax_regime: TaxRegime::Forfettario,
            albo_number: "1234".into(),
            albo_region: "Lombardia".into(),
            address: "Corso Buenos Aires 10".into(),
            city: "Milano".into(),
            province: "MI".into(),
            zip_code: "20124".into(),
            country: "IT".into(),
            phone: String::new(),
            pec_email: String::new(),
            iban: String::new(),
            coefficient: 78.0,
            profession: Profession::Psicoterapeuta,
            is_psicoanalista: false,
            specialization: String::new(),
            hide_quantity_in_invoice: false,
            initial_invoice_number: 1,
            created_at: String::new(),
            updated_at: String::new(),
        },
    }
}

#[test]
fn forfettario_wording_uses_2014_law_until_2026_and_2026_decrees_from_2027() {
    let notes_2026 = legal_notes(&document(2026, InvoiceRegime::Forfettario));
    assert_eq!(
        notes_2026,
        vec!["Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 1, commi da 54 a 89, L. n. 190 del 2014 e modificato dalla L.n. 208 del 2015 e dalla L.n. 145 del 2018 – Regime Forfettario. Imposta non dovuta."]
    );

    let notes_2027 = legal_notes(&document(2027, InvoiceRegime::Forfettario));
    assert_eq!(
        notes_2027,
        vec!["Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 157 del D.Lgs. 19 gennaio 2026, n. 10 e degli artt. da 232 a 243 del D.Lgs. 19 giugno 2026, n. 117 – Regime Forfettario. Imposta non dovuta."]
    );
}

#[test]
fn forfettario_and_enpap_still_share_one_paragraph_in_2026_and_2027() {
    let mut doc_2026 = document(2026, InvoiceRegime::Forfettario);
    doc_2026.invoice.apply_enpap = true;
    doc_2026.invoice.contributo_enpap = 2.04;
    let notes_2026 = legal_notes(&doc_2026);
    assert_eq!(notes_2026.len(), 1);
    assert!(notes_2026[0].contains("L. n. 190 del 2014"));
    assert!(notes_2026[0].ends_with("Contributo integrativo ENPAP 2% (2,04 €) addebitato al cliente ai sensi dell'art. 8, L. 21/86."));

    let mut doc_2027 = document(2027, InvoiceRegime::Forfettario);
    doc_2027.invoice.apply_enpap = true;
    doc_2027.invoice.contributo_enpap = 4.08;
    let notes_2027 = legal_notes(&doc_2027);
    assert_eq!(notes_2027.len(), 1);
    assert!(notes_2027[0].contains("art. 157 del D.Lgs. 19 gennaio 2026, n. 10"));
    assert!(notes_2027[0].ends_with("Contributo integrativo ENPAP 4% (4,08 €) addebitato al cliente ai sensi dell'art. 8, L. 21/86."));
}

#[test]
fn exempt_wording_uses_dpr_633_until_2026_and_dlgs_10_2026_from_2027() {
    let notes_2026 = legal_notes(&document(2026, InvoiceRegime::Ordinario));
    assert_eq!(
        notes_2026,
        vec!["Operazione esente da IVA ai sensi dell'art. 10, n. 18, DPR 633/72."]
    );

    let notes_2027_ord = legal_notes(&document(2027, InvoiceRegime::Ordinario));
    assert_eq!(
        notes_2027_ord,
        vec!["Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10."]
    );

    let mut doc_2027_hybrid = document(2027, InvoiceRegime::ForfettarioIvaOrdinaria);
    doc_2027_hybrid.invoice.apply_enpap = true;
    doc_2027_hybrid.invoice.contributo_enpap = 4.08;
    let notes_2027_hybrid = legal_notes(&doc_2027_hybrid);
    assert_eq!(
        notes_2027_hybrid,
        vec![
            "Contributo integrativo ENPAP 4% (4,08 €) addebitato al cliente ai sensi dell'art. 8, L. 21/86.",
            "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.",
        ]
    );
}

#[test]
fn withholding_wording_stays_unchanged_in_2026_and_2027() {
    for year in [2026, 2027] {
        let mut doc = document(year, InvoiceRegime::Ordinario);
        doc.invoice.total_tax = 22.0;
        doc.invoice.ritenuta_acconto = 20.0;
        assert_eq!(
            legal_notes(&doc),
            vec!["Si richiede di operare una ritenuta d'acconto del 20% pari a 20,00 €."]
        );
    }
}
