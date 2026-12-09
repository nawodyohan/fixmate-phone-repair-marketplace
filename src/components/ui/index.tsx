/** Shared presentational components used across every FixMate page. */

import { useEffect, useRef, useState } from 'react'
import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { IconStar, IconX, IconSearch, IconCheck } from './Icons'

/* ---------------------------------------------------------------- Button -- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'solid' | 'copper' | 'teal' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  block?: boolean
  loading?: boolean
}

export function Button({
  variant = 'solid', size = 'md', block, loading, children, className = '', disabled, ...rest
}: ButtonProps) {
  const variants: Record<string, string> = {
    solid: '', copper: 'btn--copper', teal: 'btn--teal',
    outline: 'btn--outline', ghost: 'btn--ghost', danger: 'btn--danger',
  }
  const sizes: Record<string, string> = { sm: 'btn--sm', md: '', lg: 'btn--lg' }
  return (
    <button
      className={`btn ${variants[variant]} ${sizes[size]} ${block ? 'btn--block' : ''} ${className}`.trim()}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner size={14} />}
      {children}
    </button>
  )
}

/* ---------------------------------------------------------------- Badge --- */

export function Badge({
  children, tone = 'default', className = '',
}: { children: ReactNode; tone?: 'default' | 'teal' | 'copper' | 'amber' | 'red' | 'ink'; className?: string }) {
  const tones: Record<string, string> = {
    default: '', teal: 'badge--teal', copper: 'badge--copper',
    amber: 'badge--amber', red: 'badge--red', ink: 'badge--ink',
  }
  return <span className={`badge ${tones[tone]} ${className}`.trim()}>{children}</span>
}

/** Maps a repair-request status to a readable label and colour. */
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: 'default' | 'teal' | 'copper' | 'amber' | 'red' | 'ink' }> = {
    open: { label: 'Waiting for quotes', tone: 'amber' },
    quoted: { label: 'Quotes received', tone: 'copper' },
    in_progress: { label: 'In progress', tone: 'teal' },
    completed: { label: 'Completed', tone: 'ink' },
    cancelled: { label: 'Cancelled', tone: 'red' },
    pending: { label: 'Pending', tone: 'amber' },
    accepted: { label: 'Accepted', tone: 'teal' },
    declined: { label: 'Not selected', tone: 'default' },
    withdrawn: { label: 'Withdrawn', tone: 'default' },
  }
  const entry = map[status] || { label: status, tone: 'default' as const }
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}

/* ---------------------------------------------------------------- Rating -- */

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const rounded = Math.round(value)
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <IconStar key={n} filled={n <= rounded} className={n <= rounded ? '' : 'empty'} size={size} />
      ))}
    </span>
  )
}

export function RatingLine({ value, count }: { value: number; count?: number }) {
  if (!value) return <span className="rating-line soft">No ratings yet</span>
  return (
    <span className="rating-line">
      <Stars value={value} />
      <b>{value.toFixed(1)}</b>
      {count !== undefined && <span>({count})</span>}
    </span>
  )
}

/* --------------------------------------------------------------- Avatar --- */

export function Avatar({
  initials, size = 'md', tone = 'teal',
}: { initials: string; size?: 'sm' | 'md' | 'lg'; tone?: 'teal' | 'copper' }) {
  const sizes = { sm: 'avatar--sm', md: '', lg: 'avatar--lg' }
  return (
    <div className={`avatar ${sizes[size]} ${tone === 'copper' ? 'avatar--copper' : ''}`.trim()}>
      {initials}
    </div>
  )
}

/* ---------------------------------------------------------------- Forms --- */

export function Field({
  label, hint, error, children, required,
}: { label?: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return (
    <div className="field">
      {label && (
        <label className="label">
          {label}{required && <span style={{ color: 'var(--red)' }}> *</span>}
        </label>
      )}
      {children}
      {error ? <span className="error-text">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  )
}

export function SearchInput({
  value, onChange, placeholder = 'Search',
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="search-bar">
      <IconSearch />
      <input
        className="input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/* ---------------------------------------------------------------- States -- */

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg className="spin" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity=".22" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="empty">
      <Spinner size={26} />
      <p className="mt-1 soft">{label}...</p>
    </div>
  )
}

export function EmptyState({
  icon, title, body, action,
}: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      {icon}
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="empty">
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card">
      <div className="skeleton" style={{ height: 17, width: '58%', marginBottom: 12 }} />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 11, width: `${90 - i * 14}%`, marginBottom: 8 }} />
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- Modal --- */

export function Modal({
  open, onClose, title, children, footer, wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className={`modal ${wide ? 'modal--wide' : ''}`.trim()}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- Dropdown --- */

export function Dropdown({ trigger, children }: { trigger: (open: boolean) => ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div className="dropdown" ref={ref}>
      <div onClick={() => setOpen((v) => !v)}>{trigger(open)}</div>
      {open && <div className="dropdown-menu" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  )
}

/* ----------------------------------------------------------------- Tabs --- */

export function Tabs<T extends string>({
  tabs, value, onChange,
}: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="chip-scroll mb-2" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={value === tab.id}
          className={`chip ${value === tab.id ? 'is-active' : ''}`.trim()}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count !== undefined && ` (${tab.count})`}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------ Pagination -- */

export function Pagination({
  page, totalPages, onChange,
}: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <div className="row mt-2" style={{ justifyContent: 'center' }}>
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="small muted" style={{ padding: '0 10px' }}>
        Page {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </div>
  )
}

/* ------------------------------------------------------------- Selection -- */

export function OptionButton({
  selected, title, sub, onClick, icon,
}: { selected: boolean; title: string; sub?: string; onClick: () => void; icon?: ReactNode }) {
  return (
    <button type="button" className={`option ${selected ? 'is-selected' : ''}`.trim()} onClick={onClick}>
      {icon && <span style={{ color: 'var(--copper)' }}>{icon}</span>}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="option-title">{title}</span>
        {sub && <span className="option-sub">{sub}</span>}
      </span>
      <span className="option-mark">{selected && <IconCheck size={13} />}</span>
    </button>
  )
}

/* --------------------------------------------------------------- Stat ----- */

export function Stat({
  k, v, d, tone,
}: { k: string; v: ReactNode; d?: string; tone?: 'copper' | 'teal' }) {
  return (
    <div className={`stat ${tone ? `stat--${tone}` : ''}`.trim()}>
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      {d && <div className="d">{d}</div>}
    </div>
  )
}
