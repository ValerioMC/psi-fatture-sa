// Injected before the app loads: a fake Tauri IPC backed by deterministic demo data.
(() => {
  let seed = 42
  const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const pad = (n) => String(n).padStart(2, '0')
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
  const TODAY = new Date()
  const TY = TODAY.getFullYear(), TM = TODAY.getMonth() + 1, TD = TODAY.getDate()
  const todayIso = iso(TY, TM, TD)
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); const dt = new Date(y, m - 1, d + n); return iso(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()) }

  const firstF = ['Giulia','Chiara','Francesca','Sara','Martina','Elena','Valentina','Alessia','Federica','Laura','Silvia','Anna','Beatrice','Irene','Camilla','Marta','Paola','Elisa','Serena','Noemi']
  const firstM = ['Marco','Luca','Andrea','Matteo','Alessandro','Davide','Simone','Federico','Lorenzo','Riccardo','Stefano','Giorgio','Paolo','Tommaso','Filippo']
  const lasts = ['Rossi','Bianchi','Esposito','Romano','Colombo','Ricci','Marino','Greco','Bruno','Gallo','Conti','De Luca','Mancini','Costa','Giordano','Rizzo','Lombardi','Moretti','Barbieri','Fontana','Santoro','Mariani','Rinaldi','Caruso','Ferrara','Galli','Martini','Leone','Longo','Gentile','Martinelli','Vitale','Serra','Coppola','De Santis','D\'Angelo','Marchetti','Parisi','Villa','Conte','Ferraro','Ferri','Fabbri','Bianco','Marini','Grasso','Valentini','Messina','Sala','De Angelis']
  const cities = [['Milano','MI','20121'],['Milano','MI','20135'],['Monza','MB','20900'],['Sesto San Giovanni','MI','20099'],['Bergamo','BG','24121'],['Como','CO','22100'],['Milano','MI','20144']]
  const streets = ['Via Solferino','Corso Buenos Aires','Via Tortona','Viale Monza','Via Paolo Sarpi','Corso di Porta Romana','Via Vigevano','Via Padova','Via Savona','Via Washington']

  const clients = []
  for (let i = 0; i < 50; i++) {
    const female = rand() < 0.62
    const first = female ? pick(firstF) : pick(firstM)
    const last = lasts[i]
    const [city, prov, zip] = pick(cities)
    const by = 1958 + Math.floor(rand() * 45)
    clients.push({
      id: i + 1, client_type: i === 17 ? 'azienda' : 'persona_fisica',
      first_name: i === 17 ? '' : first, last_name: i === 17 ? 'Studio Associato Hera' : last,
      birth_date: i === 17 ? undefined : iso(by, 1 + Math.floor(rand() * 12), 1 + Math.floor(rand() * 27)),
      gender: female ? 'F' : 'M',
      fiscal_code: (last.replace(/[^A-Z]/gi, '').toUpperCase() + 'XXX').slice(0, 3) + (first.toUpperCase() + 'XXX').slice(0, 3) + String(by).slice(2) + 'ABCDEHLMPRST'[Math.floor(rand() * 12)] + pad(1 + Math.floor(rand() * 28)) + 'F205' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(rand() * 26)],
      vat_number: i === 17 ? '09876543210' : undefined,
      address: `${pick(streets)} ${1 + Math.floor(rand() * 90)}`, city, province: prov, zip_code: zip,
      email: rand() < 0.8 ? `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, '')}@email.it` : undefined,
      phone: `+39 3${Math.floor(rand() * 5) + 3}${Math.floor(1000000 + rand() * 8999999)}`,
      notes: '', sts_authorization: rand() < 0.8, hide_quantity_in_invoice: null, created_at: '2025-01-10T09:00:00', updated_at: '2025-01-10T09:00:00',
    })
  }
  if (window.__MOCK_STRESS_CLIENTS) {
    const stressNames = [['Maria Concetta Giuseppina', 'Della Rovere Fontana-Albertini'], ['Bo', 'Li'], ['Anna', "D'Amico"]]
    for (let i = 0; i < 450; i++) {
      const [first, last] = stressNames[i] ?? [firstF[i % firstF.length], `${lasts[i % 50]} ${i}`]
      const base = clients[i % 50]
      clients.push({ ...base, id: 51 + i, first_name: first, last_name: last, email: i % 4 === 0 ? undefined : `${first}.${last}@studio-associato-di-psicologia-e-benessere.example`.replace(/ /g, ''), fiscal_code: i % 9 === 0 ? '' : base.fiscal_code, client_type: 'persona_fisica', vat_number: undefined })
    }
    clients.push({ ...clients[17], id: 501, last_name: 'Associazione Culturale Psicologia e Benessere della Persona ETS', email: undefined, phone: '', fiscal_code: '', address: '', city: '', zip_code: '' })
  }
  const DATA_DIR = '/Users/demo/Library/Application Support/psi-fatture-sa'
  const backupOverview = {
    database_path: `${DATA_DIR}/database.db`,
    backups_folder: `${DATA_DIR}/backups`,
    keep: 10,
    last_failure: null,
    backups: Array.from({ length: 7 }, (_, n) => {
      const day = addDays(todayIso, -n)
      const name = `psi-fatture-${day.replace(/-/g, '')}-091${n}05-auto.db`
      return { name, path: `${DATA_DIR}/backups/${name}`, size_bytes: 1_900_000 - n * 21_000, created_at: `${day} 09:1${n}:05`, reason: 'auto' }
    }),
  }
  const clientName = (c) => c.client_type === 'azienda' ? c.last_name : `${c.last_name} ${c.first_name}`

  const services = [
    ['Colloquio psicologico individuale', 'Seduta di 50 minuti', 80],
    ['Psicoterapia individuale', 'Seduta di 50 minuti', 90],
    ['Psicoterapia di coppia', 'Seduta di 75 minuti', 120],
    ['Primo colloquio conoscitivo', 'Valutazione iniziale, 60 minuti', 70],
    ['Seduta psicoanalitica', 'Setting analitico, 45 minuti', 95],
    ['Sostegno genitoriale', 'Incontro con i genitori', 85],
    ['Valutazione psicodiagnostica', 'Somministrazione e restituzione test', 110],
    ['Consulenza online', 'Videochiamata, 50 minuti', 75],
    ['Supervisione clinica', 'Per colleghi, 60 minuti', 100],
    ['Relazione clinica', 'Stesura su richiesta', 120],
  ].map(([name, description, price], i) => ({ id: i + 1, name, description, default_price: price, vat_rate: 0, is_active: i !== 9, created_at: '2025-01-01', updated_at: '2025-01-01' }))

  if (window.__MOCK_STRESS_SERVICES) {
    services.push(
      { id: 20, name: 'Psicoterapia cognitivo-comportamentale individuale con supervisione e relazione scritta per il medico curante', description: 'Percorso di dodici sedute con restituzione scritta dei risultati al medico di medicina generale e ai familiari autorizzati', default_price: 1250.5, vat_rate: 22, is_active: true, created_at: '2025-01-01', updated_at: '2025-01-01' },
      { id: 21, name: 'Gratuita', description: '', default_price: 0, vat_rate: 0, is_active: true, created_at: '2025-01-01', updated_at: '2025-01-01' },
    )
  }

  const config = {
    id: 1, title: 'Dott.ssa', first_name: 'Maria', last_name: 'Ferretti', vat_number: '12345678903', fiscal_code: 'FRRMRA80A41F205Z',
    tax_regime: 'forfettario', albo_number: '12345', albo_region: 'Lombardia', address: 'Via Solferino 24', city: 'Milano', province: 'MI', zip_code: '20121', country: 'IT',
    phone: '+39 02 1234567', pec_email: 'maria.ferretti@pec.it', iban: 'IT60X0542811101000000123456', coefficient: 78, profession: 'psicoterapeuta', is_psicoanalista: false,
    specialization: '', hide_quantity_in_invoice: false,
    initial_invoice_number: 1, created_at: '2025-01-01', updated_at: '2025-01-01',
  }

  const round2 = (v) => Math.round(v * 100) / 100
  const FISCAL_RULES_2025 = {
    from_year: 2025,
    enpap_rate: 2,
    ritenuta_rate: 20,
    bollo_amount: 2,
    bollo_threshold: 77.47,
    bollo_threshold_includes_enpap: false,
    forfettario_threshold: 85_000,
    forfettario_income_threshold: 85_000,
    forfettario_hard_threshold: 100_000,
    forfettario_ordinary_vat_allowed: false,
    forfettario_threshold_on_collected: false,
    forfettario_note: "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 1, commi da 54 a 89, L. n. 190 del 2014 e modificato dalla L.n. 208 del 2015 e dalla L.n. 145 del 2018 – Regime Forfettario. Imposta non dovuta.",
    exempt_note: "Operazione esente da IVA ai sensi dell'art. 10, n. 18, DPR 633/72.",
    inps_rate: 0.2607,
    irpef_brackets: [
      { lower: 0, upper: 28_000, rate: 0.23 },
      { lower: 28_000, upper: 50_000, rate: 0.35 },
      { lower: 50_000, upper: null, rate: 0.43 },
    ],
    addizionale_regionale_rate: 0.0173,
    addizionale_comunale_rate: 0.008,
    forfettario_tax_rate_reduced: 5,
    forfettario_tax_rate_standard: 15,
  }
  const FISCAL_RULES_TABLE = [
    FISCAL_RULES_2025,
    {
      ...FISCAL_RULES_2025,
      from_year: 2027,
      enpap_rate: 4,
      bollo_threshold_includes_enpap: true,
      forfettario_income_threshold: 100_000,
      forfettario_hard_threshold: 115_000,
      forfettario_ordinary_vat_allowed: true,
      forfettario_threshold_on_collected: true,
      forfettario_note: "Operazione senza applicazione dell'IVA effettuata ai sensi dell'art. 157 del D.Lgs. 19 gennaio 2026, n. 10 e degli artt. da 232 a 243 del D.Lgs. 19 giugno 2026, n. 117 – Regime Forfettario. Imposta non dovuta.",
      exempt_note: "Operazione esente da IVA ai sensi dell'art. 37, comma 1, lett. t), D.Lgs. 19 gennaio 2026, n. 10.",
    },
  ]
  const vatYears = new Map(window.__MOCK_VAT_YEARS ?? [])
  const collectedCompensi = (year) => {
    const rules = fiscalRulesForYear(year)
    return round2(
      invoices
        .filter((i) => i.status === 'paid' && i.paid_date && Number(i.paid_date.slice(0, 4)) === year)
        .reduce((sum, i) => sum + i.total_net + (i.marca_da_bollo ? rules.bollo_amount : 0), 0),
    )
  }
  const effectiveRegimeForYear = (year) =>
    config.tax_regime === 'forfettario' && vatYears.get(year) === true
      ? 'forfettario_iva_ordinaria'
      : config.tax_regime
  const fiscalRulesForYear = (year) => {
    for (let i = FISCAL_RULES_TABLE.length - 1; i >= 0; i--) {
      if (FISCAL_RULES_TABLE[i].from_year <= year) return FISCAL_RULES_TABLE[i]
    }
    return FISCAL_RULES_TABLE[0]
  }
  const totals = (lines, enpap, issueDate) => {
    const net = round2(lines.reduce((s, l) => s + l.quantity * l.unit_price, 0))
    const rules = fiscalRulesForYear(Number(issueDate.slice(0, 4)))
    const enpapRate = rules.enpap_rate
    const enpapOnNet = enpap ? round2(net * enpapRate / 100) : 0
    const bolloBase = rules.bollo_threshold_includes_enpap ? net + enpapOnNet : net
    const bollo = bolloBase > rules.bollo_threshold
    const bolloAmount = bollo ? rules.bollo_amount : 0
    const enpapBase = config.tax_regime === 'forfettario' ? net + bolloAmount : net
    const c = enpap ? round2(enpapBase * enpapRate / 100) : 0
    return { total_net: net, total_tax: 0, contributo_enpap: c, enpap_rate: enpapRate, ritenuta_acconto: 0, marca_da_bollo: bollo, total_gross: round2(net + c), total_due: round2(net + c + bolloAmount) }
  }

  const invoices = []
  let nextId = 1
  const counters = {}
  const weekly = clients.slice(0, 44)
  for (let y = TY - 1; y <= TY; y++) {
    const lastMonth = y === TY ? TM - 1 : 12
    for (let m = 1; m <= lastMonth; m++) {
      if (m === 8 && rand() < 0.9) { /* August: lighter */ }
      for (const c of weekly) {
        if (rand() < (m === 8 ? 0.6 : 0.38)) continue
        const svc = services[c.id % 4 === 0 ? 2 : c.id % 5 === 0 ? 4 : 1]
        const qty = m === 8 ? 1 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 3)
        const lines = [{ id: nextId * 10, invoice_id: nextId, service_id: svc.id, description: `${svc.name} — ${['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'][m - 1]} ${y}`, quantity: qty, unit_price: svc.default_price, vat_rate: 0, line_total: qty * svc.default_price }]
        counters[y] = (counters[y] ?? 0) + 1
        const lastDay = new Date(y, m, 0).getDate()
        const issue = iso(y, m, lastDay)
        const due = addDays(issue, 30)
        let status = 'paid'
        const recent = y === TY && m >= TM - 1
        if (recent) status = rand() < 0.35 ? 'paid' : 'issued'
        if (y === TY && m === TM - 2 && rand() < 0.08) status = 'issued'
        const t = totals(lines, true, issue)
        invoices.push({
          id: nextId, client_id: c.id, client_name: clientName(c), invoice_number: String(counters[y]), year: y, issue_date: issue, due_date: due,
          status, payment_method: rand() < 0.8 ? 'bonifico' : 'pos', notes: '', apply_enpap: true, tax_regime: config.tax_regime, hide_quantity: false, ...t,
          paid_date: status === 'paid' ? [addDays(issue, Math.floor(rand() * 20)), todayIso].sort()[0] : undefined, lines, created_at: issue, updated_at: issue,
        })
        nextId++
      }
    }
  }
  // A few drafts this month and one cancelled.
  for (const c of clients.slice(44, 48)) {
    const svc = services[0]
    const lines = [{ id: nextId * 10, service_id: 1, description: svc.name, quantity: 1, unit_price: 80, vat_rate: 0, line_total: 80 }]
    counters[TY] = (counters[TY] ?? 0) + 1
    invoices.push({ id: nextId, client_id: c.id, client_name: clientName(c), invoice_number: String(counters[TY]), year: TY, issue_date: iso(TY, TM, Math.max(1, TD - 3)), due_date: undefined,
      status: c.id === 47 ? 'cancelled' : 'draft', payment_method: 'bonifico', notes: '', apply_enpap: true, tax_regime: config.tax_regime, hide_quantity: false, ...totals(lines, true, iso(TY, TM, Math.max(1, TD - 3))), lines, created_at: todayIso, updated_at: todayIso })
    nextId++
  }

  // Appointments for last month, this month and next.
  const appointments = []
  let apptId = 1
  const slots = ['08:30','09:30','10:30','11:30','14:00','15:00','16:00','17:00','18:00','19:00']
  for (let offset = -1; offset <= 1; offset++) {
    const dt = new Date(TY, TM - 1 + offset, 1)
    const y = dt.getFullYear(), m = dt.getMonth() + 1
    const days = new Date(y, m, 0).getDate()
    for (let d = 1; d <= days; d++) {
      const dow = new Date(y, m - 1, d).getDay()
      if (dow === 0 || dow === 6) continue
      if (m === 8 && d > 7 && d < 25) continue
      const n = 3 + Math.floor(rand() * 5)
      const used = new Set()
      for (let k = 0; k < n; k++) {
        let s = pick(slots); if (used.has(s)) continue; used.add(s)
        const c = pick(weekly), svc = services[c.id % 4 === 0 ? 2 : 1]
        const date = iso(y, m, d)
        const [hh, mm] = s.split(':').map(Number)
        const endMin = hh * 60 + mm + (svc.id === 3 ? 75 : 50)
        const status = date < todayIso ? (rand() < 0.9 ? 'completed' : 'cancelled') : 'scheduled'
        appointments.push({ id: apptId++, client_id: c.id, client_name: clientName(c), service_id: svc.id, service_name: svc.name, date, start_time: s, end_time: `${pad(Math.floor(endMin / 60))}:${pad(endMin % 60)}`,
          status, notes: rand() < 0.1 ? 'Portare referto' : '', invoice_id: offset < 0 && status === 'completed' && rand() < 0.2 ? 1 : undefined, created_at: date, updated_at: date })
      }
    }
  }

  // Stress states for the design review, all off by default: set the flag before this script runs.
  if (window.__MOCK_UNDER_THRESHOLD) {
    const kept = invoices.filter((i) => i.year !== TY || i.id % 3 === 0 || i.status === 'draft')
    invoices.splice(0, invoices.length, ...kept)
  }
  if (window.__MOCK_NO_INVOICES) {
    invoices.length = 0
    appointments.length = 0
  }
  if (window.__MOCK_BUSY_DAY) {
    const others = appointments.filter((a) => a.date !== todayIso)
    appointments.splice(0, appointments.length, ...others)
    const longName = 'Esposito De Santis-Fontana Maria Concetta Annunziata'
    for (let k = 0; k < 11; k++) {
      const c = weekly[k]
      const start = `${pad(8 + k)}:00`
      appointments.push({ id: apptId++, client_id: c.id, client_name: k === 3 ? longName : clientName(c), service_id: 1, service_name: services[0].name, date: todayIso, start_time: start, end_time: `${pad(8 + k)}:50`,
        status: k < 4 ? 'completed' : 'scheduled', notes: k === 5 ? 'Portare il referto del neurologo e il modulo firmato' : '', created_at: todayIso, updated_at: todayIso })
    }
  }

  const MONTHS = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre']
  const clone = (x) => JSON.parse(JSON.stringify(x))
  // ── Sistema TS: a simulated queue and remote store over the demo invoices ──
  const stamp = (date, time = '10:15:00') => `${date} ${time}`
  const tsSettings = { environment: window.__MOCK_TS_TEST ? 'test' : 'produzione', username: 'FRRMRA80A41F205Z', vat_number: '12345678903' }
  const tsCreds = { password_configured: !window.__MOCK_NO_TS_CREDENTIALS, pincode_configured: !window.__MOCK_NO_TS_CREDENTIALS }
  const tsSubs = []
  let tsId = 1
  // Protocols are 17 digits: past 2^53, so they are built as strings.
  let tsProtocolSeq = 100000
  const nextProtocol = () => `99260101000${tsProtocolSeq++}`
  const tsInvoiceView = (inv) => ({ invoice_number: inv.invoice_number, invoice_year: inv.year, client_name: inv.client_name })
  const tsNew = (inv, operation, status, extra = {}) => {
    const sub = { id: tsId++, invoice_id: inv.id, ...tsInvoiceView(inv), operation, status, target_submission_id: null, environment: tsSettings.environment,
      document: { vat_number: tsSettings.vat_number, issue_date: inv.issue_date, number: inv.invoice_number }, protocol: null, outcome_code: null, outcome_message: null,
      attempt_count: 0, last_error: null, next_attempt_at: stamp(todayIso), last_attempt_at: null, sent_at: null, resolved_at: null, created_at: stamp(todayIso), updated_at: stamp(todayIso), ...extra }
    tsSubs.push(sub)
    return sub
  }
  const tsAccept = (sub, date) => Object.assign(sub, { status: 'accettata', protocol: nextProtocol(), attempt_count: sub.attempt_count + 1, sent_at: stamp(date), resolved_at: stamp(date), last_attempt_at: stamp(date) })
  const seedTs = () => {
    const paid = invoices.filter((i) => i.status === 'paid' && i.paid_date).sort((a, b) => a.paid_date.localeCompare(b.paid_date))
    const cutoff = addDays(todayIso, -40)
    paid.forEach((inv, index) => {
      const client = clients.find((c) => c.id === inv.client_id)
      if (inv.paid_date > cutoff) return
      if (client?.client_type !== 'persona_fisica') return
      const sub = tsNew(inv, 'invio', 'non_inviata', { created_at: stamp(inv.paid_date) })
      if (index % 90 === 5) Object.assign(sub, { status: 'scartata', attempt_count: 1, outcome_code: 'WS19', outcome_message: 'WS19 CF DEL CITTADINO NON VALIDO', resolved_at: stamp(addDays(inv.paid_date, 2)) })
      else tsAccept(sub, addDays(inv.paid_date, 2))
    })
    const recent = paid.filter((i) => i.paid_date > cutoff)
    if (recent[0]) tsNew(recent[0], 'invio', 'non_inviata', { attempt_count: 2, last_error: 'Sistema TS non raggiungibile: operation timed out', next_attempt_at: stamp(todayIso, '23:59:00') })
  }
  seedTs()
  const tsLive = (invoiceId) => [...tsSubs].reverse().find((s) => s.invoice_id === invoiceId && s.status === 'accettata' && s.operation !== 'annullamento' && s.environment === tsSettings.environment)
  const tsTotal = (inv) => inv.total_gross
  // ─── Email: a psypec.it mailbox, ready, and the last month's invoices already sent ───
  const EMAIL_PRESETS = [
    { provider: 'psypec', label: 'PEC psypec.it', host: 'smtps.sicurezzapostale.it', port: 465, security: 'tls', domains: ['psypec.it'], certified: true, note: "La casella PEC gratuita dell'Ordine degli Psicologi, gestita da Namirial. Usa l'indirizzo completo e la password della casella." },
    { provider: 'aruba_pec', label: 'PEC Aruba', host: 'smtps.pec.aruba.it', port: 465, security: 'tls', domains: ['pec.it', 'arubapec.it'], certified: true, note: "Una casella PEC di Aruba. Usa l'indirizzo completo e la password della casella." },
    { provider: 'gmail', label: 'Gmail', host: 'smtp.gmail.com', port: 465, security: 'tls', domains: ['gmail.com', 'googlemail.com'], certified: false, note: 'Gmail accetta solo una password per le app: si crea da account Google → Sicurezza, con la verifica in due passaggi attiva.' },
    { provider: 'custom', label: 'Altro provider', host: '', port: 465, security: 'tls', domains: [], certified: false, note: 'Server, porta e sicurezza si trovano nella guida del tuo provider, alla voce SMTP o posta in uscita.' },
  ]
  const emailAccount = window.__MOCK_EMAIL_UNSET
    ? { provider: 'psypec', sender_address: '', sender_name: 'Dott.ssa Maria Ferretti', smtp_host: 'smtps.sicurezzapostale.it', smtp_port: 465, security: 'tls', username: '', bcc_self: false, saved: false }
    : { provider: 'psypec', sender_address: 'maria.ferretti@psypec.it', sender_name: 'Dott.ssa Maria Ferretti', smtp_host: 'smtps.sicurezzapostale.it', smtp_port: 465, security: 'tls', username: 'maria.ferretti@psypec.it', bcc_self: true, saved: true }
  const emailCreds = { password_configured: !window.__MOCK_EMAIL_UNSET }
  const DEFAULT_TEMPLATE = { subject: 'Fattura n. {numero_fattura} – {professionista}', body: 'Gentile {paziente},\n\nin allegato trova la fattura n. {numero_fattura} del {data_fattura}, per un importo di {importo}.\n\nResto a disposizione per qualsiasi chiarimento.\n\nCordiali saluti,\n{professionista}' }
  let emailTemplate = { ...DEFAULT_TEMPLATE }
  const PLACEHOLDERS = [['paziente', 'Paziente'], ['nome_paziente', 'Nome del paziente'], ['numero_fattura', 'Numero fattura'], ['data_fattura', 'Data fattura'], ['importo', 'Importo dovuto'], ['scadenza', 'Scadenza'], ['professionista', 'Il tuo nome']].map(([key, label]) => ({ key, label }))
  const MONTH_NAMES = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
  const longDate = (d) => d ? `${Number(d.slice(8, 10))} ${MONTH_NAMES[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : ''
  const euro = (v) => `${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
  const fill = (text, values) => text.replace(/\{\s*([a-z_]+)\s*\}/g, (all, key) => (key in values ? values[key] : all))
  const valuesOf = (inv) => {
    const c = clients.find((x) => x.id === inv.client_id)
    const patient = c.client_type === 'azienda' ? c.last_name : `${c.first_name} ${c.last_name}`
    return { paziente: patient, nome_paziente: c.first_name || patient, numero_fattura: `${inv.invoice_number}/${inv.year}`, data_fattura: longDate(inv.issue_date), importo: euro(inv.total_due), scadenza: longDate(inv.due_date), professionista: 'Dott.ssa Maria Ferretti' }
  }
  const invoiceEmails = []
  let emailId = 1
  const emailRecord = (inv, status, error, at) => {
    const c = clients.find((x) => x.id === inv.client_id)
    const record = { id: emailId++, invoice_id: inv.id, recipient: c.email ?? 'paziente@email.it', subject: fill(emailTemplate.subject, valuesOf(inv)), attachment_name: `Fattura_${inv.invoice_number}_${inv.year}.pdf`, status, error, sent_at: at }
    invoiceEmails.unshift(record)
    return record
  }
  for (const inv of invoices.filter((i) => i.status !== 'draft' && i.status !== 'cancelled').slice(-60, -8)) {
    if (clients.find((c) => c.id === inv.client_id).email) emailRecord(inv, 'sent', null, `${addDays(inv.issue_date, 1)} 09:${pad(10 + (inv.id % 40))}:00`)
  }
  const sendDelay = () => new Promise((r) => setTimeout(r, window.__MOCK_SEND_DELAY ?? 1400))

  // ─── Terms of use: whatever version the app asks for is accepted, unless a test asks for the first launch ───
  let termsAcceptance = window.__MOCK_TERMS_PENDING ? null : { clauses_approved: true, accepted_at: '2026-10-01 09:00:00' }

  const handlers = {
    get_fiscal_year_rules: ({ year }) => fiscalRulesForYear(year),
    get_vat_year: ({ year }) => (vatYears.has(year) ? { year, ordinary_vat: vatYears.get(year) } : null),
    set_vat_year: ({ year, ordinaryVat }) => {
      if (!fiscalRulesForYear(year).forfettario_ordinary_vat_allowed) {
        throw new Error(`L'IVA ordinaria nel regime forfettario non è prevista per il ${year}`)
      }
      vatYears.set(year, Boolean(ordinaryVat))
      return { year, ordinary_vat: Boolean(ordinaryVat) }
    },
    get_ordinary_vat_status: () => {
      const year = window.__MOCK_CURRENT_YEAR ?? TY
      const rules = fiscalRulesForYear(year)
      const allowed = config.tax_regime === 'forfettario' && rules.forfettario_ordinary_vat_allowed
      const previous = window.__MOCK_PREV_COLLECTED ?? collectedCompensi(year - 1)
      const confirmed = vatYears.has(year) ? vatYears.get(year) : null
      const inBand = previous > rules.forfettario_threshold && previous <= rules.forfettario_income_threshold
      return {
        year,
        allowed,
        previous_year_collected: previous,
        confirmed,
        should_propose: allowed && confirmed === null && inBand,
      }
    },
    get_terms_acceptance: ({ version }) => (termsAcceptance ? { ...termsAcceptance, version } : null),
    accept_terms: ({ input }) => {
      if (!input.terms_accepted) throw new Error("Per usare l'app accetta le condizioni d'uso")
      if (!input.clauses_approved) throw new Error("Per usare l'app approva le clausole indicate (artt. 1341 e 1342 c.c.)")
      termsAcceptance ??= { version: input.version, clauses_approved: true, accepted_at: new Date().toISOString().slice(0, 19).replace('T', ' ') }
      return termsAcceptance
    },
    get_email_providers: () => EMAIL_PRESETS,
    get_email_account: () => emailAccount,
    update_email_account: ({ input }) => {
      const preset = EMAIL_PRESETS.find((p) => p.provider === input.provider)
      Object.assign(emailAccount, input, input.provider === 'custom' ? {} : { smtp_host: preset.host, smtp_port: preset.port, security: preset.security }, { username: input.username || input.sender_address, saved: true })
      return emailAccount
    },
    get_email_credentials_status: () => emailCreds,
    save_email_password: () => Object.assign(emailCreds, { password_configured: true }),
    delete_email_password: () => Object.assign(emailCreds, { password_configured: false }),
    check_email_connection: async () => { await sendDelay(); return window.__MOCK_EMAIL_FAIL ? { ok: false, message: 'Il server di posta non ha accettato indirizzo e password: controllali nelle Impostazioni' } : { ok: true, message: `Collegamento riuscito: le fatture partiranno da ${emailAccount.sender_address}` } },
    get_email_template: () => emailTemplate,
    update_email_template: ({ template }) => { emailTemplate = { subject: template.subject.trim(), body: template.body.trim() }; return emailTemplate },
    reset_email_template: () => { emailTemplate = { ...DEFAULT_TEMPLATE }; return emailTemplate },
    get_email_placeholders: () => PLACEHOLDERS,
    preview_email_template: ({ template }) => {
      const values = { paziente: 'Anna Bianchi', nome_paziente: 'Anna', numero_fattura: `12/${TY}`, data_fattura: longDate(todayIso), importo: '81,60 €', scadenza: longDate(addDays(todayIso, 30)), professionista: 'Dott.ssa Maria Ferretti' }
      return { subject: fill(template.subject, values), body: fill(template.body, values) }
    },
    prepare_invoice_email: ({ invoiceId }) => {
      const inv = invoices.find((i) => i.id === invoiceId)
      if (inv.status === 'draft') throw new Error('Emetti la fattura prima di inviarla al paziente')
      const c = clients.find((x) => x.id === inv.client_id)
      const values = valuesOf(inv)
      return { invoice_id: inv.id, recipient: c.email ?? '', recipient_on_file: Boolean(c.email), subject: fill(emailTemplate.subject, values), body: fill(emailTemplate.body, values), attachment_name: `Fattura_${inv.invoice_number}_${inv.year}.pdf` }
    },
    send_invoice_email: async ({ input }) => {
      await sendDelay()
      const inv = invoices.find((i) => i.id === input.invoice_id)
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
      if (window.__MOCK_EMAIL_FAIL) { emailRecord(inv, 'failed', 'Il server di posta non risponde: riprova tra qualche minuto', now); throw new Error('Il server di posta non risponde: riprova tra qualche minuto') }
      const record = emailRecord(inv, 'sent', null, now)
      record.recipient = input.recipient
      return record
    },
    send_prepared_invoice_email: async ({ invoiceId }) => {
      await sendDelay()
      const inv = invoices.find((i) => i.id === invoiceId)
      if (!clients.find((c) => c.id === inv.client_id).email) throw new Error('Il paziente non ha un indirizzo email nella sua scheda')
      return emailRecord(inv, 'sent', null, new Date().toISOString().slice(0, 19).replace('T', ' '))
    },
    list_invoice_emails: ({ filters }) => invoiceEmails.filter((e) => !filters?.invoice_id || e.invoice_id === filters.invoice_id),
    open_invoice_pdf: () => null,
    save_invoice_pdf: async () => { await sendDelay() },
    get_invoice_pdf_name: ({ invoiceId }) => { const inv = invoices.find((i) => i.id === invoiceId); return `Fattura_${inv.invoice_number}_${inv.year}.pdf` },
    'plugin:dialog|save': ({ options }) => `/Users/demo/Documents/${options?.defaultPath ?? 'Fattura.pdf'}`,
    get_config: () => (window.__MOCK_NO_CONFIG ? null : config),
    get_ts_environments: () => (window.__MOCK_TS_TEST ? ['produzione', 'test'] : ['produzione']),
    get_ts_settings: () => tsSettings,
    update_ts_settings: ({ input }) => Object.assign(tsSettings, { ...input, username: input.username.trim().toUpperCase() }),
    get_ts_credentials_status: () => tsCreds,
    save_ts_pincode: () => Object.assign(tsCreds, { pincode_configured: true }),
    delete_ts_pincode: () => Object.assign(tsCreds, { pincode_configured: false }),
    save_ts_password: () => Object.assign(tsCreds, { password_configured: true }),
    delete_ts_password: () => Object.assign(tsCreds, { password_configured: false }),
    check_ts_connection: () => tsCreds.password_configured && tsCreds.pincode_configured
      ? { ok: true, message: `Credenziali accettate dal Sistema TS (${tsSettings.environment})` }
      : { ok: false, message: 'Manca la password del Sistema TS: inseriscila nelle Impostazioni' },
    list_ts_submissions: ({ filters }) => tsSubs.filter((s) => !filters?.invoice_id || s.invoice_id === filters.invoice_id),
    enqueue_ts_submission: ({ invoiceId }) => {
      const inv = invoices.find((i) => i.id === invoiceId)
      if (inv.status !== 'paid') throw new Error('Solo le fatture pagate possono essere trasmesse al Sistema TS')
      return tsNew(inv, 'invio', 'non_inviata')
    },
    enqueue_ts_replacement: ({ submissionId }) => { const t = tsSubs.find((s) => s.id === submissionId); return tsNew(invoices.find((i) => i.id === t.invoice_id), 'sostituzione', 'non_inviata', { target_submission_id: t.id, document: t.document }) },
    enqueue_ts_cancellation: ({ submissionId }) => { const t = tsSubs.find((s) => s.id === submissionId); return tsNew(invoices.find((i) => i.id === t.invoice_id), 'annullamento', 'non_inviata', { target_submission_id: t.id, document: t.document }) },
    withdraw_ts_submission: ({ submissionId }) => { tsSubs.splice(tsSubs.findIndex((s) => s.id === submissionId), 1) },
    dispatch_ts_queue: async () => {
      const summary = { accepted: 0, rejected: 0, retrying: 0, waiting_other_environment: 0, blocked: null }
      if (!tsCreds.password_configured || !tsCreds.pincode_configured) return { ...summary, blocked: 'Manca la password del Sistema TS: inseriscila nelle Impostazioni' }
      const queued = tsSubs.filter((s) => s.status === 'non_inviata')
      const due = queued.filter((s) => s.environment === tsSettings.environment)
      summary.waiting_other_environment = queued.length - due.length
      if (due.length === 0) return summary
      const report = (processed, finished) => emitEvent('ts-dispatch-progress', { total: due.length, processed, finished, summary: { ...summary } })
      report(0, false)
      for (const [index, sub] of due.entries()) {
        await new Promise((r) => setTimeout(r, window.__MOCK_TS_CALL_MS ?? 0))
        if (window.__MOCK_TS_REJECT_EVERY && (index + 1) % window.__MOCK_TS_REJECT_EVERY === 0) {
          Object.assign(sub, { status: 'scartata', outcome_code: 'S002', outcome_message: 'S002 DATA EMISSIONE NON VALIDA' })
          summary.rejected++
        } else {
          tsAccept(sub, todayIso)
          sub.last_error = null
          const target = tsSubs.find((s) => s.id === sub.target_submission_id)
          if (target) target.status = sub.operation === 'annullamento' ? 'annullata' : 'sostituita'
          summary.accepted++
        }
        report(index + 1, false)
      }
      report(due.length, true)
      return summary
    },
    query_ts_invoice: ({ invoiceId }) => {
      const inv = invoices.find((i) => i.id === invoiceId)
      const all = tsSubs.filter((s) => s.invoice_id === invoiceId && s.status !== 'scartata' && s.protocol)
      const last = all[all.length - 1]
      if (!last) return { kind: 'not_found' }
      const cancelled = last.operation === 'annullamento'
      return { kind: 'found', document: { id: last.document, payment_date: inv.paid_date, totals: [{ expense_type: 'SP', amount: tsTotal(inv) }], refunded_totals: [], protocol: last.protocol,
        sent_date: last.sent_at.slice(0, 10), send_kind: last.operation === 'sostituzione' ? 'V' : 'I', cancelled, messages: cancelled ? [{ code: 'W010', description: "IL DOCUMENTO E' STATO ANNULLATO IN PRECEDENZA", kind: 'W' }] : [] } }
    },
    get_ts_monthly_report: ({ year, month, basis }) => {
      if (!tsCreds.password_configured) throw new Error('Manca la password del Sistema TS: inseriscila nelle Impostazioni')
      const prefix = `${year}-${pad(month)}`
      const rows = []
      for (const inv of invoices) {
        const live = tsLive(inv.id)
        if (!live) continue
        const day = basis === 'invio' ? live.sent_at.slice(0, 10) : inv.paid_date
        if (!day.startsWith(prefix)) continue
        rows.push({ vat_number: live.document.vat_number, issue_date: inv.issue_date, document_number: inv.invoice_number, payment_date: inv.paid_date, protocol: live.protocol,
          sent_date: live.sent_at.slice(0, 10), send_kind: live.operation === 'sostituzione' ? 'V' : 'I', amount: tsTotal(inv), refunded_amount: 0, invoice_id: inv.id })
      }
      if (rows.length > 3) rows.splice(2, 0, { ...rows[0], document_number: 'FT-0042', invoice_id: null, protocol: nextProtocol() })
      return rows
    },
    upsert_config: ({ input }) => Object.assign(config, input),
    list_clients: ({ search }) => (window.__MOCK_NO_CLIENTS ? [] : clients).filter((c) => !search || (clientName(c) + c.fiscal_code).toLowerCase().includes(search.toLowerCase())).sort((a, b) => clientName(a).localeCompare(clientName(b))),
    get_client: ({ id }) => clients.find((c) => c.id === id),
    create_client: ({ input }) => { const c = { ...input, id: clients.length + 1 }; clients.push(c); return c },
    update_client: ({ input }) => { const i = clients.findIndex((c) => c.id === input.id); clients[i] = { ...clients[i], ...input }; return clients[i] },
    delete_client: ({ id }) => { clients.splice(clients.findIndex((c) => c.id === id), 1) },
    list_services: ({ activeOnly }) => (window.__MOCK_NO_SERVICES ? [] : services).filter((s) => !activeOnly || s.is_active),
    create_service: ({ input }) => { const s = { ...input, id: services.length + 1 }; services.push(s); return s },
    update_service: ({ input }) => { const i = services.findIndex((s) => s.id === input.id); services[i] = { ...services[i], ...input }; return services[i] },
    delete_service: ({ id }) => { services.splice(services.findIndex((s) => s.id === id), 1) },
    list_invoices: ({ filters }) => invoices.filter((i) => (!filters.year || i.year === filters.year) && (!filters.status || i.status === filters.status) && (!filters.client_id || i.client_id === filters.client_id) && (!filters.search || (i.client_name + i.invoice_number).toLowerCase().includes(filters.search.toLowerCase())))
      .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || Number(b.invoice_number) - Number(a.invoice_number)),
    get_invoice: ({ id }) => invoices.find((i) => i.id === id),
    update_invoice: ({ input }) => {
      const i = invoices.findIndex((x) => x.id === input.id)
      const current = invoices[i]
      const newYear = Number(input.issue_date.slice(0, 4))
      const taxRegime = current.status !== 'draft' && current.year === newYear ? current.tax_regime : effectiveRegimeForYear(newYear)
      invoices[i] = { ...current, ...input, year: newYear, tax_regime: taxRegime, lines: input.lines.map((l) => ({ ...l, line_total: l.quantity * l.unit_price })), ...totals(input.lines, input.apply_enpap, input.issue_date) }
      return invoices[i]
    },
    create_invoice: ({ input }) => { const invYear = Number(input.issue_date.slice(0, 4)); const inv = { hide_quantity: false, tax_regime: effectiveRegimeForYear(invYear), ...input, id: nextId++, invoice_number: String(++counters[TY]), year: invYear, client_name: clientName(clients.find((c) => c.id === input.client_id)), lines: input.lines.map((l) => ({ ...l, line_total: l.quantity * l.unit_price })), ...totals(input.lines, input.apply_enpap, input.issue_date) }; invoices.push(inv); return inv },
    delete_invoice: ({ id }) => { invoices.splice(invoices.findIndex((i) => i.id === id), 1) },
    preview_invoice_totals: ({ lines, applyEnpap, issueDate }) => { const t = totals(lines, applyEnpap, issueDate); return { ...t, marca_da_bollo: t.marca_da_bollo ? 2 : 0 } },
    is_ts_invoice_out_of_date: () => false,
    get_backup_file_name: () => `PSI-Fatture-backup-${todayIso}.db`,
    export_backup: () => null,
    get_backup_overview: () => backupOverview,
    create_backup: () => {
      const stamp = new Date()
      const created = `${iso(stamp.getFullYear(), stamp.getMonth() + 1, stamp.getDate())} ${pad(stamp.getHours())}:${pad(stamp.getMinutes())}:${pad(stamp.getSeconds())}`
      const name = `psi-fatture-${created.replace(/[-:]/g, '').replace(' ', '-')}-manual.db`
      const file = { name, path: `${backupOverview.backups_folder}/${name}`, size_bytes: 1_912_320, created_at: created, reason: 'manual' }
      backupOverview.backups = [file, ...backupOverview.backups].slice(0, backupOverview.keep)
      return file
    },
    reveal_backups_folder: () => null,
    restore_backup: () => new Promise(() => {}),
    get_app_version: () => '0.9.7',
    install_update: () => (window.__MOCK_UPDATE_FAIL ? Promise.reject(new Error('Il download si è interrotto: la connessione è caduta a metà')) : new Promise(() => {})),
    check_for_update: () => ({ current_version: '0.9.7', latest_version: '0.9.8', update_available: true, download_url: 'https://github.com/ValerioMC/psi-fatture-sa/releases/latest/download/PSI-Fatture-macOS-arm64.dmg', platform: window.__MOCK_UPDATE_WINDOWS ? 'windows_x64' : 'mac_os_arm64', platform_label: window.__MOCK_UPDATE_WINDOWS ? 'Windows' : 'Mac con chip Apple' }),
    get_next_invoice_number: () => String((counters[TY] ?? 0) + 1),
    bulk_update_invoice_status: ({ input }) => { for (const i of invoices) if (input.ids.includes(i.id)) { i.status = input.status; i.paid_date = input.paid_date } return input.ids.length },
    preview_monthly_invoices: ({ year, month }) => {
      const prefix = `${year}-${pad(month)}`
      const by = {}
      for (const a of appointments) if (a.date.startsWith(prefix) && a.status === 'completed' && !a.invoice_id) (by[a.client_id] ??= []).push(a)
      return Object.entries(by).map(([cid, list]) => {
        const svc = services.find((s) => s.id === list[0].service_id)
        const lines = [{ service_id: svc.id, description: `${svc.name} — ${MONTHS[month - 1].toLowerCase()} ${year}`, quantity: list.length, unit_price: svc.default_price, vat_rate: 0 }]
        const t = totals(lines, true, iso(year, month, 1))
        return { client_id: Number(cid), client_name: list[0].client_name, appointment_count: list.length, lines, estimated_net: t.total_net, estimated_due: t.total_due, missing_price: false }
      }).sort((a, b) => a.client_name.localeCompare(b.client_name))
    },
    generate_monthly_invoices: ({ input }) => input.client_ids.map((id) => ({ id })),
    list_appointments: ({ dateFrom, dateTo }) => appointments.filter((a) => (!dateFrom || a.date >= dateFrom) && (!dateTo || a.date <= dateTo)),
    create_appointment: ({ input }) => { const a = { ...input, id: apptId++, client_name: clientName(clients.find((c) => c.id === input.client_id)) }; appointments.push(a); return a },
    create_recurring_appointments: ({ input }) => input.dates.map((date) => handlers.create_appointment({ input: { ...input, date, status: 'scheduled' } })),
    update_appointment: ({ input }) => { const i = appointments.findIndex((a) => a.id === input.id); appointments[i] = { ...appointments[i], ...input }; return appointments[i] },
    delete_appointment: ({ id }) => { appointments.splice(appointments.findIndex((a) => a.id === id), 1) },
    get_dashboard: ({ year }) => {
      const list = invoices.filter((i) => i.year === year && i.status !== 'cancelled')
      const sum = (arr, k) => round2(arr.reduce((s, i) => s + i[k], 0))
      const paid = list.filter((i) => i.status === 'paid')
      return {
        year, total_revenue: sum(list, 'total_due'), total_net_revenue: sum(list, 'total_net'),
        collected_compensi: collectedCompensi(year), paid_revenue: sum(paid, 'total_due'),
        unpaid_revenue: sum(list.filter((i) => i.status === 'issued' || i.status === 'overdue'), 'total_due'),
        total_invoices: list.length, paid_invoices: paid.length, draft_invoices: list.filter((i) => i.status === 'draft').length,
        monthly_revenue: MONTHS.map((name, idx) => { const ms = paid.filter((i) => Number(i.issue_date.slice(5, 7)) === idx + 1); return { month: idx + 1, month_name: name, revenue: sum(ms, 'total_due'), invoice_count: ms.length } }),
        recent_invoices: [...list].sort((a, b) => b.issue_date.localeCompare(a.issue_date)).slice(0, 5),
      }
    },
    print_current_page: () => null,
    'plugin:opener|open_url': ({ url }) => { window.__MOCK_OPENED_URL = url },
  }

  const callbacks = new Map()
  const listeners = new Map()
  let nextCallback = 1
  /** Delivers an event the way Tauri does: to every handler registered for its name. */
  function emitEvent(event, payload) {
    for (const handlerId of listeners.get(event) ?? []) callbacks.get(handlerId)?.({ event, id: handlerId, payload })
  }
  handlers['plugin:event|listen'] = ({ event, handler }) => {
    listeners.set(event, [...(listeners.get(event) ?? []), handler])
    return handler
  }
  handlers['plugin:event|unlisten'] = ({ event, eventId }) => {
    listeners.set(event, (listeners.get(event) ?? []).filter((id) => id !== eventId))
  }

  window.__TAURI_INTERNALS__ = {
    invoke: async (cmd, args = {}) => {
      const handler = handlers[cmd]
      if (!handler) { console.warn('mock: unhandled', cmd); throw new Error(`mock: ${cmd}`) }
      await new Promise((r) => setTimeout(r, 30))
      return clone((await handler(args)) ?? null)
    },
    transformCallback: (callback) => {
      const id = nextCallback++
      callbacks.set(id, callback)
      return id
    },
    metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } },
  }
})()
