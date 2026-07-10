declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      validated: {
        body?: unknown
        query?: unknown
        params?: unknown
      }
    }
  }
}

export {}
