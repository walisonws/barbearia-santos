import { STATUS_FLOW, type AppointmentStatus, type Result } from './types'

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  chegou: 'Chegou',
  em_atendimento: 'Em atendimento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  nao_compareceu: 'Não compareceu',
}

export const STATUS_COLOR: Record<AppointmentStatus, string> = {
  agendado: '#F59E0B',
  confirmado: '#3B82F6',
  chegou: '#C9A227',
  em_atendimento: '#C9A227',
  concluido: '#22C55E',
  cancelado: '#EF4444',
  nao_compareceu: '#EF4444',
}

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return STATUS_FLOW[from].includes(to)
}

export function nextAction(status: AppointmentStatus): { to: AppointmentStatus; label: string } | null {
  if (status === 'agendado') return { to: 'confirmado', label: 'Confirmar' }
  if (status === 'confirmado') return { to: 'chegou', label: 'Chegou' }
  if (status === 'chegou') return { to: 'em_atendimento', label: 'Iniciar' }
  if (status === 'em_atendimento') return { to: 'concluido', label: 'Finalizar e cobrar' }
  return null
}

export function transitionStatus(from: AppointmentStatus, to: AppointmentStatus): Result<AppointmentStatus> {
  if (!canTransition(from, to)) {
    return { ok: false, error: `Não é possível mudar de ${STATUS_LABEL[from]} para ${STATUS_LABEL[to]}.` }
  }
  return { ok: true, value: to }
}
