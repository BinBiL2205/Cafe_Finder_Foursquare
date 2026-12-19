import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { CafeDTO } from '../lib/types'

interface CafeMapProps {
  center: { lat: number; lng: number }
  cafes: CafeDTO[]
  selectedId?: string | null
  onSelect?: (id: string) => void
}

export function CafeMap({ center, cafes, selectedId, onSelect }: CafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current).setView([center.lat, center.lng], 14)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    map.setView([center.lat, center.lng], map.getZoom())
    layer.clearLayers()

    L.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: '#1d4ed8',
      fillColor: '#3b82f6',
      fillOpacity: 0.9,
      weight: 2,
    })
      .bindPopup('<strong>Lokasi Anda</strong>')
      .addTo(layer)

    cafes.forEach((cafe) => {
      const isSelected = cafe.id === selectedId
      const marker = L.circleMarker([cafe.lat, cafe.lng], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#b45309' : '#0f766e',
        fillColor: isSelected ? '#f59e0b' : '#14b8a6',
        fillOpacity: 0.9,
        weight: 2,
      })

      marker.bindPopup(
        `<div style="min-width:160px">
          <strong>${cafe.name}</strong><br/>
          <small>${cafe.address || 'Alamat tidak tersedia'}</small><br/>
          <small>${cafe.distanceKm} km</small> · 
          <a href="${cafe.mapsUrl}" target="_blank" rel="noreferrer">Buka Maps</a>
        </div>`
      )

      if (onSelect) {
        marker.on('click', () => onSelect(cafe.id))
      }

      marker.addTo(layer)
    })
  }, [center.lat, center.lng, cafes, selectedId, onSelect])

  return <div ref={containerRef} className="h-[360px] w-full rounded-xl border border-slate-200 z-0" />
}
