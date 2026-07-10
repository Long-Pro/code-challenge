import express from 'express'
import { errorHandler } from './middlewares/errorHandler'
import apiRouter from './routes'

const app = express()

app.use(express.json())

app.use('/api', apiRouter)

app.use(errorHandler)

export default app
