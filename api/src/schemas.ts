import { z } from 'zod'

export const searchCafesQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusMeters: z.coerce.number().int().min(100).max(20000).default(3000),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().min(1).max(80).optional(),
})

export type SearchCafesQuery = z.infer<typeof searchCafesQuerySchema>

export type CafeDTO = {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  distanceKm: number
  rating: number | null
  priceLevel: number | null
  contact: {
    phone: string | null
    website: string | null
  }
  mapsUrl: string
}
