import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { AppEnv } from './controllers/cafe.controller'
import { cafeRoutes } from './routes/cafe.routes'

export type Env = AppEnv

export const app = new Hono<AppEnv>()

app.use('/api/*', async (c, next) => {
  const raw = c.env.ALLOWED_ORIGIN
  const origin = raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : '*'
  return cors({
    origin,
    allowMethods: ['GET', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
    maxAge: 86400,
  })(c, next)
})

app.get('/api/health', (c) => {
  return c.json({ ok: true, configured: Boolean(c.env.FOURSQUARE_API_KEY) })
})

app.route('/api', cafeRoutes)

app.notFound((c) => c.json({ error: 'Endpoint tidak ditemukan' }, 404))
app.onError((err, c) => {
  console.error('unhandled', err)
  return c.json({ error: 'Terjadi kesalahan pada server' }, 500)
})
