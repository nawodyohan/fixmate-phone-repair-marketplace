/** Module 6.9 - the customer's dashboard: repairs, saved items and reviews. */

import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get } from '../../lib/api'
import {
  Avatar, Badge, EmptyState, Loading, RatingLine, Stat, StatusBadge, Tabs,
} from '../../components/ui'
import { IconClipboard, IconPlus, IconHeart, categoryIcon } from '../../components/ui/Icons'
import { km, lkr, lkrRange, timeAgo } from '../../utils/format'
import { useState } from 'react'
import type { Part, RepairRequest, Technician } from '../../types'

export default function CustomerDashboard() {
  const { user, favorites } = useApp()
  const [tab, setTab] = useState<'repairs' | 'saved'>('repairs')

  const { data, loading } = useAsync(() => get<{ items: RepairRequest[] }>('/api/requests'), [])

  if (loading) return <div className="page"><Loading /></div>

  const items = data?.items || []
  const active = items.filter((r) => ['open', 'quoted', 'in_progress'].includes(r.status))
  const completed = items.filter((r) => r.status === 'completed')
  const totalSpent = completed.reduce((sum, r) => sum + (r.estimateLow + r.estimateHigh) / 2, 0)

  const savedTechnicians = favorites.filter((f) => f.kind === 'technician')
  const savedParts = favorites.filter((f) => f.kind === 'part')

  return (
    <div className="page">
      <div className="row-between mb-2" style={{ flexWrap: 'wrap' }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div className="eyebrow">Dashboard</div>
          <h1>Hello, {user?.name.split(' ')[0]}</h1>
          <p className="lede">Everything you have going on with FixMate.</p>
        </div>
        <Link to="/requests/new" className="btn btn--copper">
          <IconPlus size={16} /> New repair request
        </Link>
      </div>

      <div className="grid grid-4 mb-3">
        <Stat k="Active repairs" v={active.length} d="awaiting quotes or in progress" tone="copper" />
        <Stat k="Completed" v={completed.length} d="repairs through FixMate" />
        <Stat k="Approximate spend" v={lkr(totalSpent)} d="based on accepted estimates" />
        <Stat k="Saved" v={favorites.length} d="technicians and parts" tone="teal" />
      </div>

      <Tabs
        tabs={[
          { id: 'repairs', label: 'My repairs', count: items.length },
          { id: 'saved', label: 'Saved items', count: favorites.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'repairs' && (
        <>
          {items.length === 0 ? (
            <EmptyState
              icon={<IconClipboard className="ic" />}
              title="No repairs yet"
              body="Diagnose your phone to see what a repair should cost, then send it to nearby technicians."
              action={<Link to="/diagnose" className="btn btn--copper">Diagnose my phone</Link>}
            />
          ) : (
            <div className="stack-sm">
              {items.map((r) => (
                <Link key={r.id} to={`/requests/${r.id}`} className="card card--link row-between" style={{ gap: 12 }}>
                  <div className="row" style={{ gap: 12, minWidth: 0 }}>
                    <span className="avatar avatar--sm avatar--copper">
                      {categoryIcon(r.category || 'other')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="bold truncate">{r.modelName} - {r.problemName}</div>
                      <div className="tiny muted">
                        {timeAgo(r.createdAt)}
                        {r.technicianName && ` - ${r.technicianName}`}
                      </div>
                    </div>
                  </div>
                  <div className="right nowrap">
                    <StatusBadge status={r.status} />
                    {(r.quotationCount ?? 0) > 0 && (
                      <div className="tiny muted mt-1">{r.quotationCount} quotation{r.quotationCount === 1 ? '' : 's'}</div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'saved' && (
        <>
          {favorites.length === 0 ? (
            <EmptyState
              icon={<IconHeart className="ic" />}
              title="Nothing saved yet"
              body="Tap the heart on a technician or a spare part to keep it here for later."
              action={<Link to="/technicians" className="btn btn--outline">Browse technicians</Link>}
            />
          ) : (
            <div className="stack-lg">
              {savedTechnicians.length > 0 && (
                <section>
                  <div className="section-title"><h3>Saved technicians</h3></div>
                  <div className="grid grid-3">
                    {savedTechnicians.map((f) => {
                      const t = f.target as Technician
                      return (
                        <Link key={f.id} to={`/technicians/${t.id}`} className="card card--link">
                          <div className="row mb-1">
                            <Avatar initials={t.initials} size="sm" />
                            <div style={{ minWidth: 0 }}>
                              <div className="bold truncate">{t.shopName}</div>
                              <div className="tiny muted truncate">{t.area}</div>
                            </div>
                          </div>
                          <RatingLine value={t.rating} count={t.reviewCount} />
                          <div className="small muted mt-1">
                            {lkrRange(t.serviceChargeLow, t.serviceChargeHigh)}
                            {t.distanceKm != null && ` - ${km(t.distanceKm)}`}
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                </section>
              )}

              {savedParts.length > 0 && (
                <section>
                  <div className="section-title"><h3>Saved spare parts</h3></div>
                  <div className="grid grid-3">
                    {savedParts.map((f) => {
                      const p = f.target as Part
                      return (
                        <Link key={f.id} to={`/parts/${p.id}`} className="card card--link">
                          <div className="bold clamp-2">{p.name}</div>
                          <div className="row-wrap mt-1">
                            <Badge tone={p.inStock ? 'teal' : 'red'}>
                              {p.inStock ? 'In stock' : 'Out of stock'}
                            </Badge>
                          </div>
                          <div className="price price--sm mt-1">{lkr(p.price)}</div>
                        </Link>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
