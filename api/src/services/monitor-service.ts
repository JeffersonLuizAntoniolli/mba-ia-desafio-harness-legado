import { aggregateTickets, pingDatabase } from '../repositories/monitor-repository'

export async function health() { await pingDatabase(); return { status: 'ok', db: 'ok' } }

export async function stats() {
  const [statuses, categories, priorities] = await aggregateTickets()
  const byStatus: Record<string, number> = { open: 0, in_progress: 0, resolved: 0 }
  const byCategory: Record<string, number> = { billing: 0, technical: 0, account: 0, other: 0, untriaged: 0 }
  const byPriority: Record<string, number> = { low: 0, medium: 0, high: 0, urgent: 0, untriaged: 0 }
  statuses.forEach(row => { byStatus[row.status] = row._count._all })
  categories.forEach(row => { byCategory[row.category || 'untriaged'] = row._count._all })
  priorities.forEach(row => { byPriority[row.priority || 'untriaged'] = row._count._all })
  return { byStatus, byCategory, byPriority }
}
