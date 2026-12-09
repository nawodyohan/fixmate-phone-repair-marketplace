/**
 * A lightweight map.
 *
 * FixMate plots technicians and shops without pulling in a mapping library or
 * needing an API key: the points are projected onto a plain grid with the
 * viewer at the centre. When VITE_MAPS_KEY is set, the "Open in Google Maps"
 * action hands the same coordinates to the real map instead.
 */

import { Link } from 'react-router-dom'
import { mapsLink } from '../utils/format'

export type MapPoint = { lat: number; lng: number; label: string; to?: string }

export default function MapPlate({
  you, points, height = 300,
}: { you: MapPoint; points: MapPoint[]; height?: number }) {
  const all = [you, ...points]

  // Bounding box with a little padding so pins never touch the edge.
  const lats = all.map((p) => p.lat)
  const lngs = all.map((p) => p.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const latSpan = Math.max(maxLat - minLat, 0.01)
  const lngSpan = Math.max(maxLng - minLng, 0.01)

  const place = (p: MapPoint) => ({
    left: `${8 + ((p.lng - minLng) / lngSpan) * 84}%`,
    // Latitude grows upward, screen coordinates grow downward.
    top: `${92 - ((p.lat - minLat) / latSpan) * 84}%`,
  })

  return (
    <div className="map-plate" style={{ height }}>
      {points.map((p, i) => {
        const pin = (
          <span className="map-pin" style={place(p)}>
            <span className="head">{p.label.length > 22 ? `${p.label.slice(0, 20)}...` : p.label}</span>
            <span className="tail" />
          </span>
        )
        return p.to
          ? <Link key={`${p.label}-${i}`} to={p.to} style={{ textDecoration: 'none' }}>{pin}</Link>
          : <span key={`${p.label}-${i}`}>{pin}</span>
      })}

      <span className="map-pin is-you" style={place(you)}>
        <span className="head">{you.label}</span>
        <span className="tail" />
      </span>

      <a
        className="btn btn--sm btn--outline"
        style={{ position: 'absolute', right: 10, bottom: 10, background: 'var(--surface)' }}
        href={mapsLink(you.lat, you.lng)}
        target="_blank"
        rel="noreferrer"
      >
        Open in Google Maps
      </a>
    </div>
  )
}
