export const SHOP_TZ = 'America/Fortaleza'
const FORTALEZA_OFFSET = '-03:00'

export function nowIso(now = new Date()): string {
  return now.toISOString()
}

export function todayYmd(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function ymdInShop(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))
}

export function hmInShop(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SHOP_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

export function formatDateLong(ymd: string): string {
  const iso = zonedLocalToUtcIso(ymd, '12:00')
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SHOP_TZ,
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date(iso))
}

export function formatDateShort(ymd: string): string {
  const iso = zonedLocalToUtcIso(ymd, '12:00')
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: SHOP_TZ,
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(iso))
}

export function weekdayOfYmd(ymd: string): number {
  const iso = zonedLocalToUtcIso(ymd, '12:00')
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: SHOP_TZ,
    weekday: 'short',
  }).format(new Date(iso))
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  }
  return map[weekday] ?? 0
}

export function zonedLocalToUtcIso(ymd: string, hm: string): string {
  return new Date(`${ymd}T${hm}:00${FORTALEZA_OFFSET}`).toISOString()
}

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString()
}

export function addDaysYmd(ymd: string, days: number): string {
  const utc = new Date(`${ymd}T12:00:00${FORTALEZA_OFFSET}`)
  utc.setUTCDate(utc.getUTCDate() + days)
  return todayYmd(utc)
}

export function startOfDayIso(ymd: string): string {
  return zonedLocalToUtcIso(ymd, '00:00')
}

export function endOfDayIso(ymd: string): string {
  return zonedLocalToUtcIso(addDaysYmd(ymd, 1), '00:00')
}

export function minutesOfDay(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}

export function hmFromMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function compareYmd(a: string, b: string): number {
  return a.localeCompare(b)
}

export function daysBetweenYmd(from: string, to: string): number {
  const a = new Date(`${from}T12:00:00${FORTALEZA_OFFSET}`).getTime()
  const b = new Date(`${to}T12:00:00${FORTALEZA_OFFSET}`).getTime()
  return Math.round((b - a) / 86_400_000)
}

export function startOfWeekYmd(ymd: string): string {
  const weekday = weekdayOfYmd(ymd)
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday
  return addDaysYmd(ymd, mondayOffset)
}

export function monthRange(ymd: string): { start: string; end: string } {
  const [year, month] = ymd.split('-').map(Number)
  const start = `${year}-${String(month).padStart(2, '0')}-01`
  const nextMonth = month === 12 ? 1 : month + 1
  const nextYear = month === 12 ? year + 1 : year
  const nextStart = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`
  return { start, end: addDaysYmd(nextStart, -1) }
}

export function isPastSlot(ymd: string, hm: string, now = new Date()): boolean {
  return new Date(zonedLocalToUtcIso(ymd, hm)).getTime() <= now.getTime()
}
