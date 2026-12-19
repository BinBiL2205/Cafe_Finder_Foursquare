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

export interface CafeFilterParams {
  lat: number
  lng: number
  maxDistanceKm: number
  minRating: number
  maxPriceLevel?: number
  hasContact?: boolean
}
