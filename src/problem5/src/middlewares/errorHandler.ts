import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'
import { isHttpError } from 'http-errors'
import { Prisma } from '../generated/prisma/client'

interface ErrorResponse {
  message: string
  details?: unknown
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response<ErrorResponse>,
  next: NextFunction,
) => {
  console.error(err)

  // Zod validation errors
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  // http-errors (createError.NotFound, .Conflict, etc.)
  if (isHttpError(err)) {
    return res.status(err.status).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    })
  }

  // Prisma known request errors (e.g. unique constraint, record not found)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const { status, message } = mapPrismaError(err)
    return res.status(status).json({ message })
  }

  // Unknown / unexpected errors
  return res.status(500).json({ message: 'Internal Server Error' })
}

const mapPrismaError = (err: Prisma.PrismaClientKnownRequestError) => {
  switch (err.code) {
    case 'P2002':
      return { status: 409, message: 'Resource already exists' }
    case 'P2025':
      return { status: 404, message: 'Resource not found' }
    default:
      return { status: 400, message: 'Database request error' }
  }
}
