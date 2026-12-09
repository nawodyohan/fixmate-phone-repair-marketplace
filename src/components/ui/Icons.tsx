/**
 * Inline SVG icons.
 *
 * Drawn here rather than pulled from an icon package so the app has one less
 * dependency and the strokes stay consistent with the brand.
 */

type Props = { className?: string; size?: number }

const base = (className?: string) => `ic ${className || ''}`.trim()

function Svg({ children, className, size }: Props & { children: React.ReactNode }) {
  return (
    <svg
      className={base(className)}
      width={size} height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const IconWrench = (p: Props) => (
  <Svg {...p}><path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3Z" /><path d="M14.7 6.3 18 3a4 4 0 0 1 3 3l-3.3 3.3" /></Svg>
)

export const IconPhone = (p: Props) => (
  <Svg {...p}><rect x="6" y="2" width="12" height="20" rx="2.5" /><path d="M11 18.5h2" /></Svg>
)

export const IconSearch = (p: Props) => (
  <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
)

export const IconPin = (p: Props) => (
  <Svg {...p}><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></Svg>
)

export const IconStar = ({ filled = true, ...p }: Props & { filled?: boolean }) => (
  <svg className={base(p.className)} viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.6}
    strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8Z" />
  </svg>
)

export const IconMoney = (p: Props) => (
  <Svg {...p}><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 12h.01M18 12h.01" /></Svg>
)

export const IconChip = (p: Props) => (
  <Svg {...p}><rect x="7" y="7" width="10" height="10" rx="1.6" /><path d="M10 2.5v4M14 2.5v4M10 17.5v4M14 17.5v4M2.5 10h4M2.5 14h4M17.5 10h4M17.5 14h4" /></Svg>
)

export const IconUser = (p: Props) => (
  <Svg {...p}><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Svg>
)

export const IconUsers = (p: Props) => (
  <Svg {...p}><circle cx="9" cy="8" r="3.2" /><path d="M2.8 19.5a6.3 6.3 0 0 1 12.4 0" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.9M17.6 14.4a6.3 6.3 0 0 1 3.6 5.1" /></Svg>
)

export const IconChat = (p: Props) => (
  <Svg {...p}><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20.5l1.3-5.2A8 8 0 1 1 21 12Z" /></Svg>
)

export const IconBell = (p: Props) => (
  <Svg {...p}><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z" /><path d="M10.5 20a2 2 0 0 0 3 0" /></Svg>
)

export const IconHome = (p: Props) => (
  <Svg {...p}><path d="m3.5 10.5 8.5-7 8.5 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5h4v5" /></Svg>
)

export const IconClipboard = (p: Props) => (
  <Svg {...p}><rect x="5" y="4.5" width="14" height="17" rx="2" /><path d="M9 4.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4.5v1H9Z" /><path d="M9 11h6M9 15h4" /></Svg>
)

export const IconCheck = (p: Props) => (
  <Svg {...p}><path d="m4.5 12.5 5 5 10-11" /></Svg>
)

export const IconX = (p: Props) => (
  <Svg {...p}><path d="m5.5 5.5 13 13M18.5 5.5l-13 13" /></Svg>
)

export const IconShield = (p: Props) => (
  <Svg {...p}><path d="M12 2.8 20 6v6c0 4.8-3.4 8.2-8 9.3-4.6-1.1-8-4.5-8-9.3V6Z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></Svg>
)

export const IconClock = (p: Props) => (
  <Svg {...p}><circle cx="12" cy="12" r="8.6" /><path d="M12 7v5.3l3.2 1.9" /></Svg>
)

export const IconHeart = ({ filled = false, ...p }: Props & { filled?: boolean }) => (
  <svg className={base(p.className)} viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20.3s-7.6-4.6-7.6-9.6a4.3 4.3 0 0 1 7.6-2.7 4.3 4.3 0 0 1 7.6 2.7c0 5-7.6 9.6-7.6 9.6Z" />
  </svg>
)

export const IconArrowRight = (p: Props) => (
  <Svg {...p}><path d="M4.5 12h15M14 6.5l5.5 5.5-5.5 5.5" /></Svg>
)

export const IconArrowLeft = (p: Props) => (
  <Svg {...p}><path d="M19.5 12h-15M10 6.5 4.5 12l5.5 5.5" /></Svg>
)

export const IconPlus = (p: Props) => (
  <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
)

export const IconTrash = (p: Props) => (
  <Svg {...p}><path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" /><path d="M6.5 7l.8 12.1A1.9 1.9 0 0 0 9.2 21h5.6a1.9 1.9 0 0 0 1.9-1.9L17.5 7" /></Svg>
)

export const IconEdit = (p: Props) => (
  <Svg {...p}><path d="M4.5 19.5h4L19 9a2.1 2.1 0 0 0-3-3L4.5 17.5Z" /><path d="m14.5 6.5 3 3" /></Svg>
)

export const IconFilter = (p: Props) => (
  <Svg {...p}><path d="M3.5 6h17M6.5 12h11M10 18h4" /></Svg>
)

export const IconChart = (p: Props) => (
  <Svg {...p}><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8 16v-5M12.5 16V7M17 16v-7" /></Svg>
)

export const IconBag = (p: Props) => (
  <Svg {...p}><path d="M5.5 7.5h13l-1 12.5h-11Z" /><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5" /></Svg>
)

export const IconStore = (p: Props) => (
  <Svg {...p}><path d="M4 9.5 5.3 4.5h13.4L20 9.5" /><path d="M4 9.5a2.4 2.4 0 0 0 4 1.6 2.4 2.4 0 0 0 4 0 2.4 2.4 0 0 0 4 0 2.4 2.4 0 0 0 4-1.6" /><path d="M5.5 11.8V20h13v-8.2" /><path d="M10 20v-4.5h4V20" /></Svg>
)

export const IconWater = (p: Props) => (
  <Svg {...p}><path d="M12 3.2s6 6.6 6 10.4a6 6 0 0 1-12 0C6 9.8 12 3.2 12 3.2Z" /></Svg>
)

export const IconBattery = (p: Props) => (
  <Svg {...p}><rect x="2.5" y="7.5" width="16" height="9" rx="2" /><path d="M21.5 11v2" /><path d="M5.5 10.5v3h5v-3Z" /></Svg>
)

export const IconCamera = (p: Props) => (
  <Svg {...p}><path d="M4 8h3l1.4-2h7.2L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 8Z" /><circle cx="12" cy="13" r="3.3" /></Svg>
)

export const IconSpeaker = (p: Props) => (
  <Svg {...p}><path d="M5 9.5h3l4-3.5v12l-4-3.5H5Z" /><path d="M16 9.4a3.6 3.6 0 0 1 0 5.2M18.6 7a7 7 0 0 1 0 10" /></Svg>
)

export const IconSignal = (p: Props) => (
  <Svg {...p}><path d="M4 20v-4M9.3 20v-8M14.7 20v-12M20 20V4" /></Svg>
)

export const IconCode = (p: Props) => (
  <Svg {...p}><path d="m8.5 8-4.5 4 4.5 4M15.5 8l4.5 4-4.5 4" /></Svg>
)

export const IconLogout = (p: Props) => (
  <Svg {...p}><path d="M15 4.5h3.5A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5H15" /><path d="M11 8.5 14.5 12 11 15.5M14.5 12H4" /></Svg>
)

export const IconSettings = (p: Props) => (
  <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.2M12 18.8V21M21 12h-2.2M5.2 12H3M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6M18.4 18.4l-1.6-1.6M7.2 7.2 5.6 5.6" /></Svg>
)

/** Picks an icon for a repair category. */
export function categoryIcon(category: string, className?: string) {
  const props = { className }
  switch (category) {
    case 'display': return <IconPhone {...props} />
    case 'battery': return <IconBattery {...props} />
    case 'charging': return <IconChip {...props} />
    case 'board': return <IconChip {...props} />
    case 'water': return <IconWater {...props} />
    case 'camera': return <IconCamera {...props} />
    case 'audio': return <IconSpeaker {...props} />
    case 'network': return <IconSignal {...props} />
    case 'software': return <IconCode {...props} />
    default: return <IconWrench {...props} />
  }
}
