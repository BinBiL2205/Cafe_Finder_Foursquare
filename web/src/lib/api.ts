import type { CafeDTO, CafeFilterParams } from './types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '')

export async function fetchCafes(
  params: CafeFilterParams,
  signal?: AbortSignal
): Promise<{ data: CafeDTO[]; count: number }> {
  const qs = new URLSearchParams()
  qs.set('lat', String(params.lat))
  qs.set('lng', String(params.lng))
  qs.set('maxDistanceKm', String(params.maxDistanceKm))
  qs.set('minRating', String(params.minRating))
  if (params.maxPriceLevel !== undefined) qs.set('maxPriceLevel', String(params.maxPriceLevel))
  if (params.hasContact) qs.set('hasContact', 'true')

  const res = await fetch(`${BASE_URL}/api/cafes?${qs.toString()}`, { signal })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `Gagal memuat data kafe (${res.status})`)
  }
  return (await res.json()) as { data: CafeDTO[]; count: number }
}
