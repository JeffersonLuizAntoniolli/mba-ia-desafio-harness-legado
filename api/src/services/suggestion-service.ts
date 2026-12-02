import { ApplicationError } from '../domain/errors'
import { CurrentUser } from '../domain/ticket'
import { suggestReply } from '../integrations/ai-client'
import { authService, ticketService } from './container'

export async function suggestionService(user: CurrentUser, ticketId: string) {
  if (user.role === 'customer') throw new ApplicationError(403, 'forbidden', 'Só atendentes e admins podem pedir sugestão')
  const ticket = await ticketService.getById(user, ticketId)
  const customer = await authService.findUser(ticket.customerId)
  return suggestReply({ customerName: customer ? customer.name : 'cliente', title: ticket.title, description: ticket.description })
}
