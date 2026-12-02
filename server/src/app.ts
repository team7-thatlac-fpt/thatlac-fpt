import express, { type NextFunction, type Request, type Response } from 'express'
import { foundItemsRouter } from './routes/found-items.js'

export function createApp() {
  const app = express()
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/found-items', foundItemsRouter)

  // Unknown API route
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  // Error handler: bad JSON -> 400, everything else -> 500 without leaking details.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Request body must be valid JSON' })
      return
    }
    console.error(err)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
