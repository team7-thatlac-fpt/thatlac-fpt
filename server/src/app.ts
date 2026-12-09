import express, { type NextFunction, type Request, type Response } from 'express'
import { attachUser } from './middleware/auth.js'
import { authRouter } from './routes/auth.js'
import { activityRouter, adminRouter, itemExtrasRouter } from './routes/community.js'
import { foundItemsRouter } from './routes/found-items.js'
import { lostReportsRouter } from './routes/lost-reports.js'
import { statsRouter } from './routes/stats.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '600kb' })) // room for one resized photo

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api', attachUser)
  app.use('/api/auth', authRouter)
  app.use('/api/found-items', foundItemsRouter)
  app.use('/api/found-items', itemExtrasRouter)
  app.use('/api/activity', activityRouter)
  app.use('/api/admin', adminRouter)
  app.use('/api/lost-reports', lostReportsRouter)
  app.use('/api/stats', statsRouter)

  // Unknown API route
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' })
  })

  // Error handler: bad JSON -> 400, everything else -> 500 without leaking details.
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.too.large') {
      res.status(413).json({ error: 'The request is too large' })
      return
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Request body must be valid JSON' })
      return
    }
    console.error('Unexpected API error', { method: req.method, route: req.route?.path })
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
