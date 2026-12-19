import { z } from 'zod'

const boolQuery = z
  .enum(['true', 'false'])
  .transform((val) => val === 'true')

export const CafeFilterSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  maxDistanceKm: z.coerce.number().min(0.5).max(20).default(5),
  minRating: z.coerce.number().min(0).max(5).default(0),
  maxPriceLevel: z.coerce.number().int().min(1).max(3).optional(),
  hasContact: boolQuery.optional(),
})

export type CafeFilter = z.infer<typeof CafeFilterSchema>

export interface CafeDTO {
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
