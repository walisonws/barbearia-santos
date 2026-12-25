import { formatBRL } from './money'
import { formatPhone, normalizePhone } from './phone'
import { formatDateShort, hmInShop } from './datetime'

export function waMeLink(phone: string, message: string): string | null {
  const normalized = normalizePhone(phone)
  if (!normalized) return null
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
}

export function confirmationMessage(opts: {
  clientName: string
  shopName: string
  startsAt: string
  services: string
  barberName: string
  totalCents: number
}): string {
  return [
    `Olá, ${opts.clientName}! Aqui é da ${opts.shopName}.`,
    `Seu horário está confirmado:`,
    `• ${formatDateShort(opts.startsAt.slice(0, 10) === opts.startsAt ? opts.startsAt : '')}`.replace('• ', '• '),
    `Vamos confirmar os detalhes pelo sistema.`,
  ].join('\n')
}

export function appointmentWhatsAppMessage(opts: {
  kind: 'confirmacao' | 'lembrete' | 'retorno' | 'cobranca'
  clientName: string
  shopName: string
  dateLabel: string
  timeLabel: string
  services: string
  barberName: string
  totalCents?: number
}): string {
  if (opts.kind === 'lembrete') {
    return `Oi, ${opts.clientName}! Lembrete da ${opts.shopName}: seu horário é ${opts.dateLabel} às ${opts.timeLabel} com ${opts.barberName} (${opts.services}). Te esperamos!`
  }
  if (opts.kind === 'retorno') {
    return `Oi, ${opts.clientName}! Faz um tempo que você não aparece na ${opts.shopName}. Que tal agendar um horário esta semana?`
  }
  if (opts.kind === 'cobranca') {
    return `Oi, ${opts.clientName}! Passando para lembrar da mensalidade do Clube do Corte na ${opts.shopName}. Qualquer dúvida, estamos no WhatsApp.`
  }
  const total = opts.totalCents != null ? ` Valor: ${formatBRL(opts.totalCents)}.` : ''
  return `Olá, ${opts.clientName}! Seu horário na ${opts.shopName} está marcado para ${opts.dateLabel} às ${opts.timeLabel} com ${opts.barberName} (${opts.services}).${total} Qualquer imprevisto, é só avisar.`
}

export function bookingHandoffMessage(opts: {
  clientName: string
  shopName: string
  startsAt: string
  services: string
  barberName: string
  totalCents: number
  token: string
  origin: string
}): string {
  const dateLabel = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Fortaleza',
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date(opts.startsAt))
  return [
    `Olá! Sou ${opts.clientName} e acabei de agendar na ${opts.shopName}.`,
    `${dateLabel} às ${hmInShop(opts.startsAt)}`,
    `${opts.services} com ${opts.barberName}`,
    `Total: ${formatBRL(opts.totalCents)}`,
    `Acompanhar: ${opts.origin}#/reserva/${opts.token}`,
  ].join('\n')
}

export function displayPhone(phone: string): string {
  return formatPhone(phone)
}
