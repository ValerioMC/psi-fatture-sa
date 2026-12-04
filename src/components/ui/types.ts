import type { Tone } from '@/common/lib/labels'

/** One option of a SegmentedControl. */
export interface SegmentOption<V> {
  value: V
  label: string
  /** Optional status dot before the label. */
  tone?: Tone
  /** Optional count shown after the label, e.g. how many invoices match a filter. */
  count?: number
}

/** One figure of a SummaryStrip. */
export interface SummaryFigure {
  label: string
  value: string
  hint?: string
  /** Colours the hint when it reports a state: `danger` for late, `safe` for done. */
  tone?: Tone
}

/** One option of a ComboBox. */
export interface ComboOption {
  value: number
  label: string
  /** Secondary text shown right-aligned and searched too, e.g. a codice fiscale. */
  detail?: string
}

/** How far a delivery channel (Sistema TS, email) has got for one invoice. */
export type DeliveryState = 'done' | 'waiting' | 'failed' | 'none'
