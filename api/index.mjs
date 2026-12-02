// Vercel serverless entry: the same Express app that runs locally (built to server/dist).
import { createApp } from '../server/dist/app.js'

export default createApp()
