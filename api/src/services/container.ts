import { AuthService } from './auth-service'
import { TicketService } from './ticket-service'
import { AttachmentService } from './attachment-service'
import { userRepository } from '../repositories/user-repository'
import { ticketRepository } from '../repositories/ticket-repository'
import { replyRepository } from '../repositories/reply-repository'
import { attachmentRepository } from '../repositories/attachment-repository'

export const authService = new AuthService(userRepository)
export const ticketService = new TicketService(ticketRepository, replyRepository)
export const attachmentService = new AttachmentService(attachmentRepository, ticketService)
