export type Palette = typeof light

export const light = {
  bg: '#eff2ef', surface: '#ffffff', surface2: '#f7f9f7', line: '#dfe4df',
  text: '#1b2430', muted: '#5b6672', soft: '#808b96',
  copper: '#c1743c', copperSoft: '#f7ece2', teal: '#2b6e68', tealSoft: '#e4efed',
  amber: '#d98e2b', amberSoft: '#fbf0dd', red: '#bd4438', redSoft: '#f9e7e5', onAccent: '#ffffff',
}

export const dark: Palette = {
  bg: '#12171d', surface: '#1b232c', surface2: '#212b35', line: '#2d3944',
  text: '#eef2f5', muted: '#a5b1bc', soft: '#7d8a96',
  copper: '#e08a4f', copperSoft: '#3a2a1d', teal: '#4fb3a9', tealSoft: '#1c3532',
  amber: '#e8a548', amberSoft: '#3a2e17', red: '#e0675b', redSoft: '#3d2220', onAccent: '#12171d',
}

export const lkr = (n: number | null | undefined) =>
  n == null ? '-' : `LKR ${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`

export const STATUS_LABEL: Record<string, string> = {
  open: 'Open', quoted: 'Quoted', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled',
  pending: 'Pending', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn',
}

export function ago(iso: string | null | undefined): string {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} h ago`
  return `${Math.round(hrs / 24)} d ago`
}
