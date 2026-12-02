import { Router } from 'express'
import { stats } from '../../services/monitor-service'
import { asyncHandler } from '../errors'
import { requireAuth, requireRole } from '../middlewares/auth'

const router = Router()
router.get('/', requireAuth, requireRole('admin'), asyncHandler(async (_req, res) => { res.json(await stats()) }))
export default router
