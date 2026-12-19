const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatRupiah = (n: number) => idr.format(n).replace(/\u00a0/g, ' ')

export const formatDistance = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`)

export const mapsUrl = (c: { google_maps_url: string | null; lat: number; lng: number }) =>
  c.google_maps_url ?? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`
