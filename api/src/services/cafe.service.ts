import type { CafeDTO, CafeFilter } from '../schemas/cafe.schema'

export class UpstreamApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
    this.name = 'UpstreamApiError'
  }
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const km = 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(km * 100) / 100
}

interface FoursquarePlace {
  fsq_place_id?: string
  fsq_id?: string
  name?: string
  latitude?: number
  longitude?: number
  location?: {
    formatted_address?: string
    address?: string
  }
  geocodes?: {
    main?: {
      latitude?: number
      longitude?: number
    }
  }
  rating?: number
  price?: number
  tel?: string
  website?: string
}

interface FoursquareSearchResponse {
  results?: FoursquarePlace[]
}

function normalizePriceLevel(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
  return Math.min(3, Math.max(1, Math.round(raw)))
}

function normalizeRating(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
  // Foursquare rating berskala 0-10; konversi ke skala 0-5.
  return Math.round((raw / 2) * 10) / 10
}

function mapPlaceToDTO(place: FoursquarePlace, originLat: number, originLng: number): CafeDTO | null {
  const lat = place.latitude ?? place.geocodes?.main?.latitude
  const lng = place.longitude ?? place.geocodes?.main?.longitude
  if (typeof lat !== 'number' || typeof lng !== 'number') return null

  const name = place.name?.trim()
  if (!name) return null

  return {
    id: place.fsq_place_id ?? place.fsq_id ?? `${lat},${lng}`,
    name,
    address: place.location?.formatted_address ?? place.location?.address ?? '',
    lat,
    lng,
    distanceKm: haversineKm(originLat, originLng, lat, lng),
    rating: normalizeRating(place.rating),
    priceLevel: normalizePriceLevel(place.price),
    contact: {
      phone: place.tel ?? null,
      website: place.website ?? null,
    },
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  }
}

export async function fetchCafesFromFoursquare(filter: CafeFilter, apiKey: string): Promise<CafeDTO[]> {
  const radiusMeters = Math.round(filter.maxDistanceKm * 1000)
  const url = new URL('https://places-api.foursquare.com/places/search')
  url.searchParams.set('ll', `${filter.lat},${filter.lng}`)
  url.searchParams.set('radius', String(radiusMeters))
  url.searchParams.set('query', 'cafe')
  url.searchParams.set('limit', '50')

  const authHeader =
    apiKey.startsWith('fsq3') || apiKey.startsWith('Bearer ') ? apiKey : `Bearer ${apiKey}`

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: authHeader,
      Accept: 'application/json',
      'X-Places-Api-Version': '2025-06-17',
    },
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new UpstreamApiError(`Foursquare merespons dengan status ${response.status}: ${errText}`, 502)
  }

  const payload = (await response.json()) as FoursquareSearchResponse
  const places = payload.results ?? []

  return places
    .map((p) => mapPlaceToDTO(p, filter.lat, filter.lng))
    .filter((cafe): cafe is CafeDTO => cafe !== null)
    .filter((cafe) => cafe.distanceKm <= filter.maxDistanceKm)
    .filter((cafe) => filter.minRating <= 0 || cafe.rating === null || cafe.rating >= filter.minRating)
    .filter((cafe) => filter.maxPriceLevel === undefined || cafe.priceLevel === null || cafe.priceLevel <= filter.maxPriceLevel)
    .filter((cafe) => !filter.hasContact || Boolean(cafe.contact.phone || cafe.contact.website))
    .sort((a, b) => a.distanceKm - b.distanceKm)
}
