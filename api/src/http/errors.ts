import { NextFunction, Request, Response } from 'express'
import { ApplicationError } from '../domain/errors'
import { CurrentUser } from '../domain/ticket'

type RouteRequest = Request<Record<string, string>, unknown, unknown, { status?: string; page?: string }> & { user: CurrentUser }

export function asyncHandler(fn: (req: RouteRequest, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req as RouteRequest, res, next).catch(next)
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'not_found', message: 'Rota não encontrada' })
}

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction) {
  void next // Express identifies error handlers by all four parameters.
  if (err instanceof ApplicationError) return res.status(err.status).json({ error: err.code, message: err.message })
  if (err && typeof err === 'object' && 'name' in err && err.name === 'MulterError' && 'message' in err) {
    return res.status(422).json({ error: 'validation_error', message: err.message })
  }
  if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'bad_request', message: 'JSON inválido' })
  }
  console.log('erro inesperado', err)
  res.status(500).json({ error: 'internal_error', message: 'Erro interno' })
}
