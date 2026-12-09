/** Distance helpers for the "nearby technicians" and parts-supplier views. */

const R = 6371 // earth radius, km
const toRad = (deg) => (deg * Math.PI) / 180

/** Great-circle distance in kilometres, rounded to one decimal. */
export function distanceKm(aLat, aLng, bLat, bLng) {
  if ([aLat, aLng, bLat, bLng].some((v) => typeof v !== 'number' || Number.isNaN(v))) return null
  const dLat = toRad(bLat - aLat)
  const dLng = toRad(bLng - aLng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2
  const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
  return Math.round(d * 10) / 10
}

/**
 * Ranking used by the technician list: distance, rating and price all matter,
 * so each is normalised to 0-1 and weighted. Lower is better.
 */
export function relevanceScore(tech, distance) {
  const d = distance == null ? 25 : Math.min(distance, 150)
  const distanceScore = d / 150
  const ratingScore = 1 - (tech.rating || 0) / 5
  const priceScore = Math.min((tech.serviceChargeLow || 0) / 5000, 1)
  const availability = tech.available ? 0 : 0.15
  const unverified = tech.verified ? 0 : 0.1
  return distanceScore * 0.45 + ratingScore * 0.3 + priceScore * 0.1 + availability + unverified
}
