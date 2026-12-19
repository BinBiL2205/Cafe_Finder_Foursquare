import { useEffect, useState } from 'react'
import { MapPin, Phone, Globe, Star, ExternalLink, LocateFixed } from 'lucide-react'
import { CafeMap } from '../components/CafeMap'
import { fetchCafes } from '../lib/api'
import type { CafeDTO } from '../lib/types'

const DEFAULT_CENTER = { lat: -6.2088, lng: 106.8456 } // Jakarta

export default function Home() {
  const [center, setCenter] = useState(DEFAULT_CENTER)
  const [maxDistanceKm, setMaxDistanceKm] = useState(5)
  const [minRating, setMinRating] = useState(0)
  const [maxPriceLevel, setMaxPriceLevel] = useState<number | undefined>(undefined)
  const [hasContact, setHasContact] = useState(false)

  const [cafes, setCafes] = useState<CafeDTO[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser tidak mendukung geolokasi')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setError(null)
      },
      () => {
        setError('Izin lokasi ditolak, menggunakan lokasi default (Jakarta)')
      }
    )
  }

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    fetchCafes(
      {
        lat: center.lat,
        lng: center.lng,
        maxDistanceKm,
        minRating,
        maxPriceLevel,
        hasContact,
      },
      controller.signal
    )
      .then((res) => {
        setCafes(res.data)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Gagal memuat data kafe')
      })
      .finally(() => {
        setLoading(false)
      })

    return () => controller.abort()
  }, [center.lat, center.lng, maxDistanceKm, minRating, maxPriceLevel, hasContact])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight">Cafe Finder</h1>
            <p className="text-xs text-slate-500">Temukan kafe terdekat via OpenStreetMap &amp; Geoapify</p>
          </div>
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
          >
            <LocateFixed className="h-4 w-4 text-blue-600" />
            Lokasi Saya
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Jarak Maks: {maxDistanceKm} km
            <input
              type="range"
              min={0.5}
              max={20}
              step={0.5}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="accent-teal-600"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Rating Minimal: {minRating > 0 ? minRating : 'Semua'}
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-800"
            >
              <option value={0}>Semua Rating</option>
              <option value={3.5}>3.5+</option>
              <option value={4}>4.0+</option>
              <option value={4.5}>4.5+</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Level Harga Maks
            <select
              value={maxPriceLevel ?? ''}
              onChange={(e) => setMaxPriceLevel(e.target.value ? Number(e.target.value) : undefined)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-800"
            >
              <option value="">Semua Harga</option>
              <option value={1}>$ (Murah)</option>
              <option value={2}>$$ (Sedang)</option>
              <option value={3}>$$$ (Premium)</option>
            </select>
          </label>

          <label className="flex items-center gap-2 self-end pb-1.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={hasContact}
              onChange={(e) => setHasContact(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            Punya Kontak
          </label>
        </section>

        <CafeMap center={center} cafes={cafes} selectedId={selectedId} onSelect={setSelectedId} />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              {loading ? 'Memuat kafe...' : `${cafes.length} Kafe Ditemukan`}
            </h2>
          </div>

          {!loading && cafes.length === 0 && !error && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Tidak ada kafe yang sesuai dengan filter di sekitar lokasi ini.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {cafes.map((cafe) => (
              <article
                key={cafe.id}
                onClick={() => setSelectedId(cafe.id)}
                className={`cursor-pointer rounded-xl border bg-white p-4 transition hover:shadow-sm ${
                  selectedId === cafe.id ? 'border-amber-500 ring-1 ring-amber-500' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{cafe.name}</h3>
                  <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700">
                    {cafe.distanceKm} km
                  </span>
                </div>

                <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{cafe.address || 'Alamat tidak tersedia'}</span>
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  {cafe.rating !== null && (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      {cafe.rating}
                    </span>
                  )}
                  {cafe.priceLevel !== null && (
                    <span className="font-medium text-slate-700">{'$'.repeat(cafe.priceLevel)}</span>
                  )}
                  {cafe.contact.phone && (
                    <a
                      href={`tel:${cafe.contact.phone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 hover:text-teal-700"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {cafe.contact.phone}
                    </a>
                  )}
                  {cafe.contact.website && (
                    <a
                      href={cafe.contact.website}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 hover:text-teal-700"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Website
                    </a>
                  )}
                  <a
                    href={cafe.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="ml-auto inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                  >
                    Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
