import { describe, it, expect, vi, afterEach } from 'vitest'
import { app } from './app'
import { haversineKm } from './services/cafe.service'

const env = {
  FOURSQUARE_API_KEY: 'test-foursquare-key',
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Cafe Finder BFF API (Foursquare)', () => {
  it('GET /api/health mengembalikan status konfigurasi', async () => {
    const res = await app.request('/api/health', {}, env)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, configured: true })
  })

  it('menolak /api/cafes tanpa lat dan lng', async () => {
    const res = await app.request('/api/cafes', {}, env)
    expect(res.status).toBe(400)
  })

  it('mengembalikan 500 jika FOURSQUARE_API_KEY belum diset', async () => {
    const res = await app.request('/api/cafes?lat=-6.2&lng=106.8', {}, {})
    expect(res.status).toBe(500)
  })

  it('menghitung jarak Haversine dengan benar', () => {
    expect(haversineKm(-6.2, 106.8, -6.2, 106.8)).toBe(0)
    const km = haversineKm(-6.2, 106.8, -6.21, 106.81)
    expect(km).toBeGreaterThan(1)
    expect(km).toBeLessThan(2)
  })

  it('memetakan, memfilter harga/rating, dan mengurutkan CafeDTO dari Foursquare', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              fsq_id: 'fsq-mahal',
              name: 'Kopi Premium',
              location: { formatted_address: 'Jl. Mahal No. 2' },
              geocodes: { main: { latitude: -6.202, longitude: 106.802 } },
              rating: 9.2,
              price: 3,
              tel: '08123456789',
            },
            {
              fsq_id: 'fsq-murah',
              name: 'Kopi Hemat',
              location: { formatted_address: 'Jl. Hemat No. 1' },
              geocodes: { main: { latitude: -6.201, longitude: 106.801 } },
              rating: 8.8,
              price: 1,
              website: 'https://kopihemat.id',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    )

    const res = await app.request('/api/cafes?lat=-6.2&lng=106.8&maxDistanceKm=5&maxPriceLevel=2&hasContact=true', {}, env)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { count: number; data: Array<Record<string, unknown>> }
    expect(body.count).toBe(1)
    expect(body.data[0]).toMatchObject({
      id: 'fsq-murah',
      name: 'Kopi Hemat',
      address: 'Jl. Hemat No. 1',
      lat: -6.201,
      lng: 106.801,
      rating: 4.4,
      priceLevel: 1,
      contact: { phone: null, website: 'https://kopihemat.id' },
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=-6.201,106.801',
    })
  })
})
