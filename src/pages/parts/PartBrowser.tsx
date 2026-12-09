/**
 * Module 6.4 - spare parts finder.
 * Every category from the concept document is covered, with quality grade,
 * price, stock, warranty and the distance to the supplier.
 */

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync, useDebounced } from '../../utils/useAsync'
import { get } from '../../lib/api'
import {
  Badge, Button, EmptyState, Pagination, SearchInput, SkeletonCard,
} from '../../components/ui'
import { IconChip, IconPin, IconShield } from '../../components/ui/Icons'
import { km, lkr, QUALITY_LABEL, QUALITY_TONE } from '../../utils/format'
import type { Paged, Part } from '../../types'

export default function PartBrowser() {
  const { area, catalog, isSaved, toggleSaved } = useApp()
  const [params, setParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(params.get('category') || '')
  const [modelId, setModelId] = useState(params.get('modelId') || '')
  const [quality, setQuality] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('relevance')
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebounced(search)

  const { data, loading, error } = useAsync(
    () => get<Paged<Part>>('/api/parts', {
      lat: area.lat, lng: area.lng, q: debouncedSearch, category, modelId, quality, sort, page,
      perPage: 12, inStock: inStockOnly || undefined, maxPrice: maxPrice || undefined,
    }),
    [area.lat, area.lng, debouncedSearch, category, modelId, quality, inStockOnly, maxPrice, sort, page],
  )

  function setCategoryParam(id: string) {
    setCategory(id)
    setPage(1)
    const next = new URLSearchParams(params)
    if (id) next.set('category', id); else next.delete('category')
    setParams(next, { replace: true })
  }

  return (
    <div className="page page--wide">
      <div className="page-head">
        <div className="eyebrow">Spare parts</div>
        <h1>Find genuine spare parts</h1>
        <p className="lede">
          Compare original, OEM+ and compatible parts side by side - with the price,
          the warranty and which supplier near {area.name.split(' - ').pop()} has it in stock.
        </p>
      </div>

      <div className="grid grid-sidebar">
        <aside className="stack">
          <div className="panel">
            <div className="panel-head"><h3>Filters</h3></div>
            <div className="panel-body stack">
              <div className="field">
                <label className="label">Phone model</label>
                <select className="select" value={modelId} onChange={(e) => { setModelId(e.target.value); setPage(1) }}>
                  <option value="">Any model</option>
                  {(catalog?.models || []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label className="label">Part quality</label>
                <select className="select" value={quality} onChange={(e) => { setQuality(e.target.value); setPage(1) }}>
                  <option value="">Any quality</option>
                  <option value="original">Original</option>
                  <option value="oem_plus">OEM+</option>
                  <option value="copy">Copy</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </div>

              <div className="field">
                <label className="label">Price under</label>
                <select className="select" value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(1) }}>
                  <option value="">Any price</option>
                  <option value="1000">LKR 1,000</option>
                  <option value="5000">LKR 5,000</option>
                  <option value="10000">LKR 10,000</option>
                  <option value="20000">LKR 20,000</option>
                </select>
              </div>

              <label className="check">
                <input type="checkbox" checked={inStockOnly} onChange={(e) => { setInStockOnly(e.target.checked); setPage(1) }} />
                In stock only
              </label>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCategoryParam(''); setModelId(''); setQuality('')
                  setMaxPrice(''); setInStockOnly(false); setSearch('')
                }}
              >
                Clear all filters
              </Button>
            </div>
          </div>

          <div className="panel hide-sm">
            <div className="panel-head"><h3>Part category</h3></div>
            <div className="list">
              <button
                className="list-item"
                style={{ background: !category ? 'var(--surface-2)' : undefined, border: 0, width: '100%', cursor: 'pointer', textAlign: 'left', fontWeight: !category ? 650 : undefined }}
                onClick={() => setCategoryParam('')}
              >
                All categories
              </button>
              {(catalog?.partCategories || []).map((c) => (
                <button
                  key={c.id}
                  className="list-item"
                  style={{
                    background: category === c.id ? 'var(--copper-soft)' : undefined,
                    border: 0, width: '100%', cursor: 'pointer', textAlign: 'left',
                    fontWeight: category === c.id ? 650 : undefined,
                  }}
                  onClick={() => setCategoryParam(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="row-wrap mb-2" style={{ gap: 10 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Search part name, model or supplier" />
            </div>
            <select className="select" style={{ width: 'auto' }} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
              <option value="relevance">Best match</option>
              <option value="price_low">Price: low to high</option>
              <option value="price_high">Price: high to low</option>
              <option value="distance">Nearest supplier</option>
              <option value="rating">Best rated supplier</option>
            </select>
          </div>

          <div className="chip-scroll mb-2">
            <button className={`chip ${!category ? 'is-active' : ''}`.trim()} onClick={() => setCategoryParam('')}>
              All parts
            </button>
            {(catalog?.partCategories || []).map((c) => (
              <button
                key={c.id}
                className={`chip ${category === c.id ? 'is-active' : ''}`.trim()}
                onClick={() => setCategoryParam(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="small muted mb-2">
            {loading ? 'Searching...' : `${data?.total ?? 0} part${data?.total === 1 ? '' : 's'} found`}
          </div>

          {error && <EmptyState title="Could not load parts" body={error} />}

          {loading && <div className="grid grid-3">{[0, 1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} />)}</div>}

          {!loading && data?.items.length === 0 && (
            <EmptyState
              icon={<IconChip className="ic" />}
              title="No part matches those filters"
              body="Try a different model, or clear the quality and price filters."
            />
          )}

          {!loading && data && data.items.length > 0 && (
            <div className="grid grid-3">
              {data.items.map((p) => (
                <div key={p.id} className="card">
                  <div className="row-between mb-1" style={{ alignItems: 'flex-start' }}>
                    <Link to={`/parts/${p.id}`} className="card-title" style={{ color: 'var(--ink)' }}>
                      {p.name}
                    </Link>
                    <button
                      className={`icon-btn ${isSaved('part', p.id) ? 'is-on' : ''}`.trim()}
                      onClick={() => toggleSaved('part', p.id)}
                      aria-label="Save part"
                    >
                      ♥
                    </button>
                  </div>

                  <div className="row-wrap mb-1">
                    <Badge tone={QUALITY_TONE[p.quality]}>{QUALITY_LABEL[p.quality]}</Badge>
                    <Badge tone={p.inStock ? 'teal' : 'red'}>
                      {p.inStock ? `${p.stock} in stock` : 'Out of stock'}
                    </Badge>
                    {p.warrantyMonths > 0 && (
                      <Badge><IconShield size={11} /> {p.warrantyMonths}m warranty</Badge>
                    )}
                  </div>

                  <p className="tiny muted clamp-2">{p.note}</p>

                  {p.compatibleModels && p.compatibleModels.length > 0 && (
                    <p className="tiny soft mt-1 clamp-2">
                      Fits: {p.compatibleModels.join(', ')}
                    </p>
                  )}

                  <hr className="divider" style={{ margin: '12px 0' }} />

                  <div className="row-between">
                    <div style={{ minWidth: 0 }}>
                      <div className="price price--sm">{lkr(p.price)}</div>
                      <div className="tiny soft truncate">
                        <IconPin size={11} /> {p.supplierName} - {km(p.distanceKm)}
                      </div>
                    </div>
                    <Link to={`/parts/${p.id}`} className="btn btn--sm btn--outline">Details</Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
        </div>
      </div>
    </div>
  )
}
