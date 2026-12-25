import type { AppState } from '../domain/types'
import { createInitialState } from './seed'

/** IDs and phones that shipped with the original demo seed. */
export const LEGACY_DEMO_CLIENT_IDS = [
  'cli_joao',
  'cli_lucas',
  'cli_marcos',
  'cli_rafa',
  'cli_bruno',
  'cli_diego',
  'cli_andre',
  'cli_paulo',
] as const

export const LEGACY_DEMO_APPOINTMENT_IDS = [
  'apt_hoje_1',
  'apt_hoje_2',
  'apt_hoje_3',
  'apt_hoje_4',
  'apt_hoje_5',
  'apt_hoje_6',
  'apt_amanha_1',
  'apt_ontem_1',
] as const

export const LEGACY_DEMO_PHONES = [
  '85999990000',
  '85999990001',
  '85999990002',
  '85988110001',
  '85988110002',
  '85988110003',
  '85988110004',
  '85988110005',
  '85988110006',
  '85988110007',
  '85988110008',
  '5585999990000',
  '5585999990001',
  '5585999990002',
  '5585988110001',
  '5585988110002',
  '5585988110003',
  '5585988110004',
  '5585988110005',
  '5585988110006',
  '5585988110007',
  '5585988110008',
] as const

const DEMO_CLIENT_IDS = new Set<string>(LEGACY_DEMO_CLIENT_IDS)
const DEMO_APPOINTMENT_IDS = new Set<string>(LEGACY_DEMO_APPOINTMENT_IDS)
const DEMO_PHONES = new Set<string>(LEGACY_DEMO_PHONES)

function digits(value: string | undefined): string {
  return (value ?? '').replace(/\D/g, '')
}

function isDemoPhone(value: string | undefined): boolean {
  const raw = digits(value)
  if (!raw) return false
  if (DEMO_PHONES.has(raw)) return true
  if (raw.startsWith('55') && DEMO_PHONES.has(raw.slice(2))) return true
  return false
}

export function isLegacyDemoState(state: AppState): boolean {
  if (state.demo === true) return true
  if (state.clients.some((client) => DEMO_CLIENT_IDS.has(client.id) || isDemoPhone(client.phone))) return true
  if (state.appointments.some((appointment) => DEMO_APPOINTMENT_IDS.has(appointment.id))) return true
  if (state.barbers.some((barber) => barber.id === 'bar_rafael')) return true
  return false
}

function scrubKnownDemoPhones(state: AppState): AppState {
  const shopPhone = isDemoPhone(state.shop.phone) ? '' : state.shop.phone
  const shopWhatsapp = isDemoPhone(state.shop.whatsapp) ? '' : state.shop.whatsapp
  return {
    ...state,
    demo: false,
    shop: { ...state.shop, phone: shopPhone, whatsapp: shopWhatsapp },
    barbers: state.barbers.map((barber) => (isDemoPhone(barber.phone) ? { ...barber, phone: '' } : barber)),
  }
}

/**
 * Old installs saved the demo seed in localStorage. Wipe that seed on load.
 * If the owner already cleared demo mode, keep real user-created records.
 */
export function migrateLoadedState(state: AppState): { state: AppState; migrated: boolean } {
  if (isLegacyDemoState(state)) {
    return { state: createInitialState(), migrated: true }
  }
  const scrubbed = scrubKnownDemoPhones(state)
  const migrated =
    scrubbed.shop.phone !== state.shop.phone ||
    scrubbed.shop.whatsapp !== state.shop.whatsapp ||
    scrubbed.barbers.some((barber, index) => barber.phone !== state.barbers[index]?.phone) ||
    state.demo === true
  return { state: scrubbed, migrated }
}
