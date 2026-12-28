/** The yearly dashboard figures and ordinary-VAT proposal status. */
import { invoke } from '@tauri-apps/api/core'
import type { DashboardData, OrdinaryVatStatus } from '@/features/dashboard/model/dashboard'

export const getDashboard = (year: number) => invoke<DashboardData>('get_dashboard', { year })
export const getOrdinaryVatStatus = () => invoke<OrdinaryVatStatus>('get_ordinary_vat_status')
