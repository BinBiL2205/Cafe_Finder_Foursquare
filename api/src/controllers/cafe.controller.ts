import type { Context } from 'hono'
import { CafeFilterSchema } from '../schemas/cafe.schema'
import { fetchCafesFromFoursquare, UpstreamApiError } from '../services/cafe.service'

export interface AppEnv {
  Bindings: {
    FOURSQUARE_API_KEY?: string
    ALLOWED_ORIGIN?: string
  }
}

export async function getCafesController(c: Context<AppEnv>): Promise<Response> {
  const apiKey = c.env.FOURSQUARE_API_KEY
  if (!apiKey) {
    return c.json({ error: 'FOURSQUARE_API_KEY belum dikonfigurasi' }, 500)
  }

  const parsed = CafeFilterSchema.safeParse(c.req.query())
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }))
    return c.json({ error: 'Parameter query tidak valid', issues }, 400)
  }

  try {
    const cafes = await fetchCafesFromFoursquare(parsed.data, apiKey)
    c.header('Cache-Control', 'public, max-age=60')
    return c.json({ data: cafes, count: cafes.length })
  } catch (error) {
    if (error instanceof UpstreamApiError) {
      console.error('Upstream Foursquare error:', error.message)
      return c.json({ error: 'Gagal mengambil data kafe dari penyedia eksternal' }, 502)
    }
    console.error('Unexpected error in getCafesController:', error)
    return c.json({ error: 'Terjadi kesalahan pada server' }, 500)
  }
}
