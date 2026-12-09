/** The app shell: top navigation, mobile bottom bar, footer and toasts. */

import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import {
  IconBell, IconChat, IconHome, IconPhone, IconUser, IconWrench, IconChip,
  IconLogout, IconSettings, IconClipboard, IconPin, IconChart, IconStore, IconCheck,
} from '../ui/Icons'
import { Avatar, Badge, Button, Dropdown, Modal } from '../ui'
import { initialsOf, timeAgo } from '../../utils/format'

/* --------------------------------------------------------- area selector -- */

function AreaPicker() {
  const { area, setArea, catalog } = useApp()
  const [open, setOpen] = useState(false)

  const detect = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Snap to the nearest known service area so distances stay meaningful.
        const nearest = (catalog?.areas || []).reduce<{ a: typeof area; d: number } | null>((best, a) => {
          const d = Math.hypot(a.lat - coords.latitude, a.lng - coords.longitude)
          return !best || d < best.d ? { a, d } : best
        }, null)
        if (nearest) setArea(nearest.a)
        setOpen(false)
      },
      () => setOpen(false),
      { timeout: 8000 },
    )
  }

  return (
    <>
      <button className="btn btn--ghost btn--sm hide-sm" onClick={() => setOpen(true)}>
        <IconPin size={15} />
        <span className="truncate" style={{ maxWidth: 150 }}>{area.name}</span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Your location"
        footer={<Button variant="outline" onClick={() => setOpen(false)}>Close</Button>}
      >
        <p className="muted small mb-2">
          FixMate sorts technicians and spare-part shops by distance from here.
        </p>
        <Button variant="teal" size="sm" onClick={detect} className="mb-2">
          <IconPin size={15} /> Use my current location
        </Button>
        <div className="option-grid" style={{ maxHeight: 340, overflowY: 'auto' }}>
          {(catalog?.areas || []).map((a) => (
            <button
              key={a.name}
              className={`option ${a.name === area.name ? 'is-selected' : ''}`.trim()}
              onClick={() => { setArea(a); setOpen(false) }}
            >
              <span style={{ flex: 1 }}><span className="option-title">{a.name}</span></span>
              <span className="option-mark">{a.name === area.name && <IconCheck size={13} />}</span>
            </button>
          ))}
        </div>
      </Modal>
    </>
  )
}

/* ------------------------------------------------------------ notifications */

function NotificationBell() {
  const { notifications, unread, markAllRead } = useApp()
  const navigate = useNavigate()

  return (
    <Dropdown
      trigger={() => (
        <button className="icon-btn bell" aria-label="Notifications">
          <IconBell />
          {unread > 0 && <span className="bell-dot">{unread > 9 ? '9+' : unread}</span>}
        </button>
      )}
    >
      <div className="row-between" style={{ padding: '11px 14px', borderBottom: '1px solid var(--line)' }}>
        <b className="small">Notifications</b>
        {unread > 0 && (
          <button className="btn btn--ghost btn--sm" onClick={markAllRead}>Mark all read</button>
        )}
      </div>
      <div style={{ maxHeight: 340, overflowY: 'auto' }}>
        {notifications.length === 0 && (
          <p className="small muted" style={{ padding: '18px 14px', margin: 0 }}>
            Nothing yet. Quotations and replies will appear here.
          </p>
        )}
        {notifications.slice(0, 8).map((n) => (
          <button
            key={n.id}
            className="dropdown-item"
            style={{ alignItems: 'flex-start', background: n.read ? undefined : 'var(--copper-soft)' }}
            onClick={() => navigate(n.link || '/')}
          >
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="bold small" style={{ display: 'block' }}>{n.title}</span>
              <span className="tiny muted clamp-2" style={{ display: 'block' }}>{n.body}</span>
              <span className="tiny soft">{timeAgo(n.createdAt)}</span>
            </span>
          </button>
        ))}
      </div>
    </Dropdown>
  )
}

/* ------------------------------------------------------------------- navbar */

function Navbar() {
  const { user, logout } = useApp()
  const navigate = useNavigate()

  const links = [
    { to: '/diagnose', label: 'Diagnose' },
    { to: '/technicians', label: 'Technicians' },
    { to: '/parts', label: 'Spare parts' },
    { to: '/requests', label: 'My repairs' },
  ]

  const dashboardLink =
    user?.role === 'technician' ? { to: '/technician', label: 'Technician dashboard', icon: <IconWrench size={15} /> }
    : user?.role === 'supplier' ? { to: '/supplier', label: 'Supplier dashboard', icon: <IconStore size={15} /> }
    : user?.role === 'admin' ? { to: '/admin', label: 'Admin panel', icon: <IconChart size={15} /> }
    : { to: '/dashboard', label: 'My dashboard', icon: <IconClipboard size={15} /> }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">F</span>
          <span className="brand-name">Fix<span>Mate</span></span>
        </Link>

        <nav className="nav-links">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="spacer" />
        <AreaPicker />

        {user ? (
          <>
            <Link to="/messages" className="icon-btn" aria-label="Messages"><IconChat /></Link>
            <NotificationBell />
            <Dropdown
              trigger={() => (
                <button className="row" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>
                  <Avatar initials={initialsOf(user.name)} size="sm" tone="copper" />
                </button>
              )}
            >
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--line)' }}>
                <div className="bold">{user.name}</div>
                <div className="tiny muted">{user.email}</div>
                <Badge tone="teal" className="mt-1">{user.role}</Badge>
              </div>
              <button className="dropdown-item" onClick={() => navigate(dashboardLink.to)}>
                {dashboardLink.icon} {dashboardLink.label}
              </button>
              <button className="dropdown-item" onClick={() => navigate('/profile')}>
                <IconSettings size={15} /> Profile settings
              </button>
              <div className="dropdown-sep" />
              <button className="dropdown-item" onClick={() => { logout(); navigate('/') }}>
                <IconLogout size={15} /> Sign out
              </button>
            </Dropdown>
          </>
        ) : (
          <div className="row" style={{ gap: 6 }}>
            <Link to="/login" className="btn btn--ghost btn--sm">Sign in</Link>
            <Link to="/register" className="btn btn--copper btn--sm">Create account</Link>
          </div>
        )}
      </div>
    </header>
  )
}

/* -------------------------------------------------------------- bottom nav */

function BottomNav() {
  const { user } = useApp()
  const items = [
    { to: '/', label: 'Home', icon: <IconHome className="ic" />, end: true },
    { to: '/requests', label: 'Repairs', icon: <IconClipboard className="ic" /> },
    { to: '/parts', label: 'Parts', icon: <IconChip className="ic" /> },
    { to: '/technicians', label: 'Technicians', icon: <IconWrench className="ic" /> },
    { to: user ? '/profile' : '/login', label: 'Profile', icon: <IconUser className="ic" /> },
  ]
  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-inner">
        {items.map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.end}
            className={({ isActive }) => `bottom-link ${isActive ? 'active' : ''}`}
          >
            {i.icon}
            {i.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/* ----------------------------------------------------------------- footer */

function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', background: 'var(--surface)', marginTop: 40 }}>
      <div className="page" style={{ paddingTop: 28, paddingBottom: 28 }}>
        <div className="grid grid-4" style={{ gap: 26 }}>
          <div>
            <div className="brand mb-1">
              <span className="brand-mark">F</span>
              <span className="brand-name">Fix<span>Mate</span></span>
            </div>
            <p className="small muted">
              Diagnose. Estimate. Repair.<br />Trusted technicians, nearby.
            </p>
          </div>
          <div>
            <h4 className="mb-1">For customers</h4>
            <div className="stack-sm small">
              <Link to="/diagnose">Diagnose my phone</Link>
              <Link to="/technicians">Find a technician</Link>
              <Link to="/parts">Find spare parts</Link>
              <Link to="/requests">My repair requests</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-1">For technicians</h4>
            <div className="stack-sm small">
              <Link to="/register?role=technician">Join as a technician</Link>
              <Link to="/technician">Technician dashboard</Link>
              <Link to="/register?role=supplier">Sell spare parts</Link>
            </div>
          </div>
          <div>
            <h4 className="mb-1">About</h4>
            <p className="small muted">
              FixMate reduces e-waste by making repair the easy choice, and gives
              independent technicians a steady stream of qualified leads.
            </p>
          </div>
        </div>
        <hr className="divider" />
        <div className="row-between small soft">
          <span>FixMate - Mobile Repair &amp; Technician Finder</span>
          <span>Final year project demo - prices are estimates only</span>
        </div>
      </div>
    </footer>
  )
}

/* ----------------------------------------------------------------- toasts */

function Toasts() {
  const { toasts } = useApp()
  if (!toasts.length) return null
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone === 'ok' ? 'toast--ok' : t.tone === 'err' ? 'toast--err' : ''}`.trim()}>
          {t.text}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ layout */

export default function Layout() {
  const location = useLocation()
  const hideChrome = ['/login', '/register'].includes(location.pathname)

  return (
    <>
      {!hideChrome && <Navbar />}
      <main>
        <Outlet />
      </main>
      {!hideChrome && <Footer />}
      {!hideChrome && <BottomNav />}
      <Toasts />
    </>
  )
}
