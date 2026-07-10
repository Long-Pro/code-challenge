import { NextFunction, Request, Response } from 'express'
import createError from 'http-errors'
import { ZodError, ZodType } from 'zod'

export interface ValidationSchemas {
  body?: ZodType
  query?: ZodType
  params?: ZodType
}

export const validate =
  (schemas: ValidationSchemas) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      req.validated = {}

      if (schemas.body) {
        req.validated.body = schemas.body.parse(req.body)
      }
      if (schemas.query) {
        req.validated.query = schemas.query.parse(req.query)
      }
      if (schemas.params) {
        req.validated.params = schemas.params.parse(req.params)
      }

      next()
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
        return next(createError(400, 'Validation failed', { details }))
      }
      next(err)
    }
  }
