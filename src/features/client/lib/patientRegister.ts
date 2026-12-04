/** Whose record in the patient register still lacks what an invoice or its email needs. */
import type { Client } from '@/features/client/model/client'
import type { SummaryFigure } from '@/components/ui/types'
import { plural } from '@/common/lib/labels'

export type MissingField = 'codice fiscale' | 'indirizzo' | 'email'

export type ClientForCompleteness = Pick<
  Client,
  'client_type' | 'fiscal_code' | 'vat_number' | 'address' | 'city' | 'zip_code' | 'email'
>

const blank = (value: string | undefined): boolean => (value ?? '').trim() === ''

/** Fields an invoice or its email would be missing, in the order the form asks for them. */
export function missingFields(client: ClientForCompleteness): MissingField[] {
  const missing: MissingField[] = []
  const hasTaxId = client.client_type === 'azienda' ? !blank(client.vat_number) || !blank(client.fiscal_code) : !blank(client.fiscal_code)
  if (!hasTaxId) missing.push('codice fiscale')
  if (blank(client.address) || blank(client.city) || blank(client.zip_code)) missing.push('indirizzo')
  if (blank(client.email)) missing.push('email')
  return missing
}

export type RegisterEntry = ClientForCompleteness & Pick<Client, 'sts_authorization'>

/** The register's four figures; `inCare` is null until the invoices that tell who is in care have loaded. */
export function registerFigures(clients: readonly RegisterEntry[], inCare: number | null, careWindowDays: number): SummaryFigure[] {
  return [sizeFigure(clients), consentFigure(clients), careFigure(clients.length, inCare, careWindowDays), incompleteFigure(clients)]
}

function sizeFigure(clients: readonly RegisterEntry[]): SummaryFigure {
  const companies = clients.filter((client) => client.client_type === 'azienda').length
  const hint = companies > 0 ? `di cui ${plural(companies, 'azienda o ente', 'aziende o enti')}` : 'Tutte persone fisiche'
  return { label: 'Pazienti', value: String(clients.length), hint }
}

function consentFigure(clients: readonly RegisterEntry[]): SummaryFigure {
  const consenting = clients.filter((client) => client.sts_authorization).length
  const share = clients.length > 0 ? Math.round((consenting / clients.length) * 100) : 0
  return { label: 'Consenso Sistema TS', value: `${share}%`, hint: `${consenting} su ${clients.length} autorizzano la trasmissione` }
}

function careFigure(total: number, inCare: number | null, windowDays: number): SummaryFigure {
  const billed = `fatturati negli ultimi ${windowDays} giorni`
  if (inCare === null) return { label: 'In carico', value: '—', hint: billed }
  return { label: 'In carico', value: String(inCare), hint: `${billed} · ${plural(total - inCare, 'inattivo', 'inattivi')}` }
}

function incompleteFigure(clients: readonly RegisterEntry[]): SummaryFigure {
  const incomplete = clients.filter((client) => missingFields(client).length > 0)
  if (incomplete.length === 0) return { label: 'Da completare', value: '0', hint: 'Anagrafiche pronte per fattura ed email', tone: 'safe' }
  return { label: 'Da completare', value: String(incomplete.length), hint: incompleteHint(incomplete), tone: 'warn' }
}

function incompleteHint(incomplete: readonly RegisterEntry[]): string {
  const withoutEmail = incomplete.filter((client) => missingFields(client).includes('email')).length
  const blockingInvoice = incomplete.filter((client) => missingFields(client).some((field) => field !== 'email')).length
  const parts: string[] = []
  if (blockingInvoice > 0) parts.push(`${blockingInvoice} senza CF o indirizzo`)
  if (withoutEmail > 0) parts.push(`${withoutEmail} senza email`)
  return parts.join(' · ')
}
