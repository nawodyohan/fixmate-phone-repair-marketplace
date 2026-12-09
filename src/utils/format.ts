/** Formatting helpers - money is always LKR, dates are always short and local. */

export function lkr(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  return `LKR ${Math.round(value).toLocaleString('en-LK')}`
}

/** "LKR 12,000 - 18,000", collapsing to one figure when the band is flat. */
export function lkrRange(low: number | null, high: number | null): string {
  if (low == null && high == null) return '-'
  if (low == null) return lkr(high)
  if (high == null || low === high) return lkr(low)
  return `${lkr(low)} - ${Math.round(high).toLocaleString('en-LK')}`
}

export function km(value: number | null | undefined): string {
  if (value === null || value === undefined) return ''
  if (value < 1) return `${Math.round(value * 1000)} m away`
  return `${value.toFixed(1)} km away`
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return ''
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const mins = Math.round((Date.now() - then) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return shortDate(iso)
}

export function clockTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export const initialsOf = (name: string): string =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export const QUALITY_LABEL: Record<string, string> = {
  original: 'Original',
  oem_plus: 'OEM+',
  copy: 'Copy',
  refurbished: 'Refurbished',
}

export const QUALITY_TONE: Record<string, 'teal' | 'copper' | 'amber' | 'default'> = {
  original: 'teal',
  oem_plus: 'copper',
  copy: 'default',
  refurbished: 'amber',
}

/** WhatsApp deep link - strips everything that is not a digit. */
export const whatsappLink = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const telLink = (phone: string) => `tel:${phone.replace(/\s/g, '')}`

export const mapsLink = (lat: number, lng: number, label?: string) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}${label ? `&query_place_id=${encodeURIComponent(label)}` : ''}`
