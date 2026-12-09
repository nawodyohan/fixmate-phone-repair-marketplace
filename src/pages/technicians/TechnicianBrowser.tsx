/**
 * Module 6.5 - nearby technician finder, with the sort and filter controls
 * named in the concept document: distance, rating, price, availability and
 * repair type. A map view plots the same results.
 */

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync, useDebounced } from '../../utils/useAsync'
import { get } from '../../lib/api'
import {
  Avatar, Badge, Button, EmptyState, Pagination, RatingLine, SearchInput, SkeletonCard, Tabs,
} from '../../components/ui'
import { IconShield, IconWrench, IconPin, IconFilter, IconClock } from '../../components/ui/Icons'
import MapPlate from '../../components/MapPlate'
import { km, lkrRange } from '../../utils/format'
import type { Paged, Technician } from '../../types'

export default function TechnicianBrowser() {
  const { area, catalog, isSaved, toggleSaved } = useApp()
  const [params, setParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(params.get('category') || '')
  const [sort, setSort] = useState(params.get('sort') || 'relevance')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [minRating, setMinRating] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [maxDistance, setMaxDistance] = useState('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<'list' | 'map'>('list')
  const [showFilters, setShowFilters] = useState(false)

  const debouncedSearch = useDebounced(search)

  const { data, loading, error } = useAsync(
    () => get<Paged<Technician>>('/api/technicians', {
      lat: area.lat, lng: area.lng, q: debouncedSearch, category, sort, page, perPage: 9,
      available: availableOnly || undefined,
      verified: verifiedOnly || undefined,
      minRating: minRating || undefined,
      maxPrice: maxPrice || undefined,
      maxDistance: maxDistance || undefined,
    }),
    [area.lat, area.lng, debouncedSearch, category, sort, page,
     availableOnly, verifiedOnly, minRating, maxPrice, maxDistance],
  )

  function pickCategory(id: string) {
    setCategory(id)
    setPage(1)
    const next = new URLSearchParams(params)
    if (id) next.set('category', id); else next.delete('category')
    setParams(next, { replace: true })
  }

  const activeFilters = [availableOnly, verifiedOnly, minRating, maxPrice, maxDistance].filter(Boolean).length

  return (
    <div className="page page--wide">
      <div className="page-head">
        <div className="eyebrow">Technicians</div>
        <h1>Repair technicians near you</h1>
        <p className="lede">
          Ranked by distance from {area.name}, customer rating and price.
          Verified shops have had their identity and workshop confirmed by FixMate.
        </p>
      </div>

      <div className="grid grid-sidebar">
        {/* ------------------------------------------------------- filters */}
        <aside className="stack">
          <div className="panel">
            <div className="panel-head">
              <h3>Filters</h3>
              {activeFilters > 0 && (
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setAvailableOnly(false); setVerifiedOnly(false)
                    setMinRating(''); setMaxPrice(''); setMaxDistance('')
                  }}
                >
                  Clear ({activeFilters})
                </button>
              )}
            </div>
            <div className="panel-body stack">
              <label className="check">
                <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1) }} />
                Available now
              </label>
              <label className="check">
                <input type="checkbox" checked={verifiedOnly} onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(1) }} />
                Verified only
              </label>

              <div className="field">
                <label className="label">Minimum rating</label>
                <select className="select" value={minRating} onChange={(e) => { setMinRating(e.target.value); setPage(1) }}>
                  <option value="">Any rating</option>
                  <option value="4.5">4.5 and above</option>
                  <option value="4">4.0 and above</option>
                  <option value="3.5">3.5 and above</option>
                </select>
              </div>

              <div className="field">
                <label className="label">Service charge starts under</label>
                <select className="select" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }}>
                  <option value="">Any price</option>
                  <option value="1000">LKR 1,000</option>
                  <option value="1500">LKR 1,500</option>
                  <option value="2000">LKR 2,000</option>
                  <option value="3000">LKR 3,000</option>
                </select>
              </div>

              <div className="field">
                <label className="label">Within</label>
                <select className="select" value={maxDistance} onChange={(e) => { setMaxDistance(e.target.value); setPage(1) }}>
                  <option value="">Any distance</option>
                  <option value="3">3 km</option>
                  <option value="5">5 km</option>
                  <option value="10">10 km</option>
                  <option value="25">25 km</option>
                </select>
              </div>
            </div>
          </div>

          <div className="panel hide-sm">
            <div className="panel-head"><h3>Repair type</h3></div>
            <div className="list">
              <button
                className={`list-item ${!category ? 'bold' : ''}`.trim()}
                style={{ background: !category ? 'var(--surface-2)' : undefined, border: 0, width: '100%', cursor: 'pointer', textAlign: 'left' }}
                onClick={() => pickCategory('')}
              >
                All repair types
              </button>
              {(catalog?.repairCategories || []).map((c) => (
                <button
                  key={c.id}
                  className="list-item"
                  style={{
                    background: category === c.id ? 'var(--copper-soft)' : undefined,
                    border: 0, width: '100%', cursor: 'pointer', textAlign: 'left',
                    fontWeight: category === c.id ? 650 : undefined,
                  }}
                  onClick={() => pickCategory(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* --------------------------------------------------------- results */}
        <div>
          <div className="row-wrap mb-2" style={{ gap: 10 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search shop, area or speciality" />
            </div>
            <select className="select" style={{ width: 'auto' }} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
              <option value="relevance">Best match</option>
              <option value="distance">Nearest first</option>
              <option value="rating">Highest rated</option>
              <option value="price">Lowest price</option>
              <option value="experience">Most repairs done</option>
            </select>
            <Button variant="outline" onClick={() => setShowFilters((v) => !v)} className="hide-sm">
              <IconFilter size={15} /> {view === 'list' ? 'List' : 'Map'}
            </Button>
          </div>

          <div className="chip-scroll mb-2">
            <button className={`chip ${!category ? 'is-active' : ''}`.trim()} onClick={() => pickCategory('')}>
              All types
            </button>
            {(catalog?.repairCategories || []).map((c) => (
              <button
                key={c.id}
                className={`chip ${category === c.id ? 'is-active' : ''}`.trim()}
                onClick={() => pickCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="row-between mb-2">
            <span className="small muted">
              {loading ? 'Searching...' : `${data?.total ?? 0} technician${data?.total === 1 ? '' : 's'}`}
            </span>
            <Tabs
              tabs={[{ id: 'list', label: 'List' }, { id: 'map', label: 'Map' }]}
              value={view}
              onChange={setView}
            />
          </div>

          {view === 'map' && data && (
            <div className="mb-2">
              <MapPlate
                you={{ lat: area.lat, lng: area.lng, label: 'You' }}
                points={data.items.map((t) => ({
                  lat: t.lat, lng: t.lng, label: t.shopName, to: `/technicians/${t.id}`,
                }))}
                height={340}
              />
            </div>
          )}

          {error && <EmptyState title="Could not load technicians" body={error} />}

          {loading && (
            <div className="grid grid-2">
              {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} lines={4} />)}
            </div>
          )}

          {!loading && data?.items.length === 0 && (
            <EmptyState
              icon={<IconWrench className="ic" />}
              title="No technician matches those filters"
              body="Try clearing a filter, widening the distance, or choosing a different repair type."
              action={<Button variant="outline" onClick={() => {
                setCategory(''); setAvailableOnly(false); setVerifiedOnly(false)
                setMinRating(''); setMaxPrice(''); setMaxDistance(''); setSearch('')
              }}>Clear all filters</Button>}
            />
          )}

          {!loading && data && data.items.length > 0 && (
            <div className="grid grid-2">
              {data.items.map((t) => (
                <div key={t.id} className="card">
                  <div className="row mb-2">
                    <Avatar initials={t.initials} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link to={`/technicians/${t.id}`} className="card-title truncate" style={{ color: 'var(--ink)', display: 'block' }}>
                        {t.shopName}
                      </Link>
                      <div className="tiny muted truncate">{t.name} - {t.area}</div>
                    </div>
                    <button
                      className={`icon-btn ${isSaved('technician', t.id) ? 'is-on' : ''}`.trim()}
                      onClick={() => toggleSaved('technician', t.id)}
                      aria-label="Save technician"
                    >
                      ♥
                    </button>
                  </div>

                  <div className="row-wrap mb-1">
                    <RatingLine value={t.rating} count={t.reviewCount} />
                    {t.verified && <Badge tone="teal"><IconShield size={12} /> Verified</Badge>}
                    <Badge tone={t.available ? 'teal' : 'default'}>
                      {t.available ? 'Available' : 'Busy'}
                    </Badge>
                  </div>

                  <p className="small muted clamp-2">{t.about}</p>

                  <div className="row-wrap mt-2">
                    {t.categories.slice(0, 4).map((c) => (
                      <Badge key={c}>{catalog?.repairCategories.find((x) => x.id === c)?.label || c}</Badge>
                    ))}
                    {t.categories.length > 4 && <Badge>+{t.categories.length - 4}</Badge>}
                  </div>

                  <hr className="divider" style={{ margin: '14px 0' }} />

                  <div className="row-between small mb-2">
                    <span className="row muted" style={{ gap: 5 }}>
                      <IconPin size={14} /> {km(t.distanceKm)}
                    </span>
                    <span className="row muted" style={{ gap: 5 }}>
                      <IconClock size={14} /> {t.completedRepairs.toLocaleString()} repairs
                    </span>
                  </div>

                  <div className="row-between">
                    <div>
                      <div className="tiny soft">Service charge</div>
                      <b className="price price--sm">{lkrRange(t.serviceChargeLow, t.serviceChargeHigh)}</b>
                    </div>
                    <Link to={`/technicians/${t.id}`} className="btn btn--sm">View profile</Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && (
            <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
          )}
        </div>
      </div>
    </div>
  )
}
