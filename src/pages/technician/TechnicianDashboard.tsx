/**
 * Module 6.10 - the technician's separate interface.
 * Leads, quotations, active jobs, services and prices, ratings and earnings.
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get, patch, post } from '../../lib/api'
import {
  Avatar, Badge, Button, EmptyState, Field, Loading, Modal, RatingLine, Stars,
  Stat, StatusBadge, Tabs,
} from '../../components/ui'
import {
  IconClipboard, IconPin, IconPlus, IconTrash, IconShield, IconChat, categoryIcon,
} from '../../components/ui/Icons'
import { initialsOf, km, lkr, lkrRange, shortDate, timeAgo } from '../../utils/format'
import type { Quotation, RepairRequest, Review, Technician, TechnicianService } from '../../types'

type Summary = {
  technician: Technician
  stats: Record<string, number>
  recentReviews: Review[]
  jobs: RepairRequest[]
  quotations: (Quotation & { request: RepairRequest })[]
}

type Tab = 'leads' | 'quotes' | 'jobs' | 'services' | 'reviews'

export default function TechnicianDashboard() {
  const { catalog, toast } = useApp()
  const [tab, setTab] = useState<Tab>('leads')
  const [busy, setBusy] = useState(false)

  const summary = useAsync(() => get<Summary>('/api/technician/summary'), [])
  const leads = useAsync(() => get<{ items: RepairRequest[] }>('/api/technician/leads'), [])

  /* quotation form */
  const [quoteFor, setQuoteFor] = useState<RepairRequest | null>(null)
  const [quote, setQuote] = useState({
    priceLow: '', priceHigh: '', timeEstimate: '', partsNeeded: '', available: '', note: '',
  })

  /* service editor */
  const [serviceOpen, setServiceOpen] = useState(false)
  const [service, setService] = useState({ category: 'display', name: '', low: '', high: '', time: '' })

  if (summary.loading) return <div className="page"><Loading label="Loading your workshop" /></div>
  if (summary.error || !summary.data) {
    return <div className="page"><EmptyState title="Could not load the dashboard" body={summary.error || ''} /></div>
  }

  const { technician: t, stats, recentReviews, jobs, quotations } = summary.data
  const leadItems = (leads.data?.items || []).filter((r) => !r.alreadyQuoted)
  const activeJobs = jobs.filter((r) => r.status === 'in_progress')
  const doneJobs = jobs.filter((r) => r.status === 'completed')

  async function sendQuote() {
    if (!quoteFor || !quote.priceLow || !quote.priceHigh) {
      toast('Enter both ends of your price range', 'err')
      return
    }
    setBusy(true)
    try {
      await post(`/api/requests/${quoteFor.id}/quotations`, {
        ...quote, priceLow: Number(quote.priceLow), priceHigh: Number(quote.priceHigh),
      })
      toast('Quotation sent', 'ok')
      setQuoteFor(null)
      setQuote({ priceLow: '', priceHigh: '', timeEstimate: '', partsNeeded: '', available: '', note: '' })
      leads.reload()
      summary.reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  async function saveTechnician(partial: Record<string, unknown>, message: string) {
    setBusy(true)
    try {
      await patch(`/api/technicians/${t.id}`, partial)
      toast(message, 'ok')
      summary.reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  function addService() {
    if (!service.name) {
      toast('Give the service a name', 'err')
      return
    }
    const next: Partial<TechnicianService>[] = [
      ...t.services,
      {
        category: service.category as TechnicianService['category'],
        name: service.name,
        low: Number(service.low) || 0,
        high: Number(service.high) || 0,
        time: service.time,
      },
    ]
    saveTechnician({ services: next }, 'Service added to your price list')
    setServiceOpen(false)
    setService({ category: 'display', name: '', low: '', high: '', time: '' })
  }

  function removeService(id: string) {
    saveTechnician({ services: t.services.filter((s) => s.id !== id) }, 'Service removed')
  }

  async function setJobStatus(request: RepairRequest, status: string) {
    setBusy(true)
    try {
      await patch(`/api/requests/${request.id}`, { status })
      toast(status === 'completed' ? 'Repair marked complete' : 'Job updated', 'ok')
      summary.reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page page--wide">
      {/* ------------------------------------------------------------ header */}
      <div className="row-between mb-2" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="row" style={{ gap: 14 }}>
          <Avatar initials={t.initials} size="lg" />
          <div>
            <div className="eyebrow">Technician dashboard</div>
            <h1 style={{ fontSize: 26 }}>{t.shopName}</h1>
            <div className="row-wrap mt-1">
              <RatingLine value={t.rating} count={t.reviewCount} />
              {t.verified
                ? <Badge tone="teal"><IconShield size={12} /> Verified</Badge>
                : <Badge tone="amber">Awaiting verification</Badge>}
            </div>
          </div>
        </div>

        <div className="stack-sm">
          <label className="check">
            <input
              type="checkbox"
              checked={t.available}
              onChange={(e) => saveTechnician({ available: e.target.checked },
                e.target.checked ? 'You are now accepting work' : 'Marked as busy')}
            />
            Available for new repairs
          </label>
          <Link to={`/technicians/${t.id}`} className="btn btn--outline btn--sm">
            View my public profile
          </Link>
        </div>
      </div>

      {/* ------------------------------------------------------------- stats */}
      <div className="grid grid-4 mb-3">
        <Stat k="Open leads" v={leadItems.length} d="waiting for a quotation" tone="copper" />
        <Stat k="Win rate" v={`${stats.winRate}%`} d={`${stats.quotesAccepted} of ${stats.quotesSent} quotes`} />
        <Stat k="Active jobs" v={stats.activeJobs} d="in the workshop now" tone="teal" />
        <Stat k="Quoted value" v={lkr(stats.estimatedEarnings)} d="accepted quotations" />
      </div>

      <Tabs
        tabs={[
          { id: 'leads', label: 'New leads', count: leadItems.length },
          { id: 'quotes', label: 'My quotations', count: quotations.length },
          { id: 'jobs', label: 'Jobs', count: jobs.length },
          { id: 'services', label: 'Services & prices', count: t.services.length },
          { id: 'reviews', label: 'Ratings', count: t.reviewCount },
        ]}
        value={tab}
        onChange={setTab}
      />

      {/* ------------------------------------------------------------- leads */}
      {tab === 'leads' && (
        leadItems.length === 0 ? (
          <EmptyState
            icon={<IconClipboard className="ic" />}
            title="No new leads right now"
            body="When a customer nearby reports a fault you cover, it appears here straight away."
          />
        ) : (
          <div className="stack-sm">
            {leadItems.map((r) => (
              <div key={r.id} className="card">
                <div className="row-between" style={{ flexWrap: 'wrap', gap: 12, alignItems: 'flex-start' }}>
                  <div className="row" style={{ gap: 12, minWidth: 0, flex: 1 }}>
                    <span className="avatar avatar--sm avatar--copper">
                      {categoryIcon(r.category || 'other')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="row-wrap" style={{ gap: 7 }}>
                        <b>{r.modelName}</b>
                        <Badge>{r.problemName}</Badge>
                        {r.matchesCategory && <Badge tone="teal">Matches your skills</Badge>}
                      </div>
                      <div className="tiny muted mt-1">
                        <IconPin size={11} /> {r.area} - {km(r.distanceKm)} - {timeAgo(r.createdAt)}
                      </div>
                      {r.notes && <p className="small muted clamp-2 mt-1">{r.notes}</p>}
                      {(r.budgetLow || r.budgetHigh) && (
                        <div className="tiny mt-1">
                          Customer budget: <b>{lkrRange(r.budgetLow, r.budgetHigh)}</b>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="right nowrap">
                    <div className="tiny soft">FixMate estimate</div>
                    <b className="price price--sm">{lkrRange(r.estimateLow, r.estimateHigh)}</b>
                    <div className="tiny muted mt-1">{r.quotationCount} quote{r.quotationCount === 1 ? '' : 's'} so far</div>
                    <div className="btn-row mt-2" style={{ justifyContent: 'flex-end' }}>
                      <Link to={`/requests/${r.id}`} className="btn btn--sm btn--ghost">Details</Link>
                      <Button size="sm" variant="copper" onClick={() => setQuoteFor(r)}>Quote</Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* -------------------------------------------------------- quotations */}
      {tab === 'quotes' && (
        quotations.length === 0 ? (
          <EmptyState title="No quotations sent yet" body="Quote for a lead and it will be tracked here." />
        ) : (
          <div className="panel">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Repair</th>
                    <th>Customer</th>
                    <th className="num">Your quote</th>
                    <th>Sent</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((q) => (
                    <tr key={q.id}>
                      <td>
                        <b>{q.request?.modelName}</b>
                        <div className="tiny muted">{q.request?.problemName}</div>
                      </td>
                      <td className="muted">{q.request?.customerName}</td>
                      <td className="num bold nowrap">{lkrRange(q.priceLow, q.priceHigh)}</td>
                      <td className="muted small nowrap">{timeAgo(q.createdAt)}</td>
                      <td><StatusBadge status={q.status} /></td>
                      <td className="right">
                        <Link to={`/requests/${q.requestId}`} className="btn btn--sm btn--ghost">Open</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* --------------------------------------------------------------- jobs */}
      {tab === 'jobs' && (
        jobs.length === 0 ? (
          <EmptyState title="No jobs yet" body="When a customer accepts your quotation, the repair appears here." />
        ) : (
          <div className="stack-lg">
            {activeJobs.length > 0 && (
              <section>
                <div className="section-title"><h3>In the workshop</h3></div>
                <div className="stack-sm">
                  {activeJobs.map((r) => (
                    <div key={r.id} className="card row-between" style={{ flexWrap: 'wrap', gap: 12 }}>
                      <div style={{ minWidth: 0 }}>
                        <b>{r.modelName} - {r.problemName}</b>
                        <div className="tiny muted">
                          {r.customerName} - {r.area} - started {timeAgo(r.updatedAt)}
                        </div>
                      </div>
                      <div className="btn-row">
                        <Link to={`/messages?technician=${t.id}&request=${r.id}`} className="btn btn--sm btn--outline">
                          <IconChat size={14} /> Message
                        </Link>
                        <Button size="sm" variant="teal" loading={busy} onClick={() => setJobStatus(r, 'completed')}>
                          Mark complete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {doneJobs.length > 0 && (
              <section>
                <div className="section-title">
                  <h3>Completed</h3>
                  <span className="count">{doneJobs.length} repairs</span>
                </div>
                <div className="stack-sm">
                  {doneJobs.map((r) => (
                    <Link key={r.id} to={`/requests/${r.id}`} className="card card--link row-between">
                      <div style={{ minWidth: 0 }}>
                        <b className="truncate">{r.modelName} - {r.problemName}</b>
                        <div className="tiny muted">{r.customerName} - {shortDate(r.updatedAt)}</div>
                      </div>
                      <StatusBadge status={r.status} />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      )}

      {/* ----------------------------------------------------------- services */}
      {tab === 'services' && (
        <div className="stack">
          <div className="panel">
            <div className="panel-head">
              <h3>Your price list</h3>
              <Button size="sm" variant="copper" onClick={() => setServiceOpen(true)}>
                <IconPlus size={14} /> Add a service
              </Button>
            </div>
            {t.services.length === 0 ? (
              <div className="panel-body">
                <p className="muted small">
                  Published prices win more work - customers filter by price and skip
                  shops that make them ask.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Category</th>
                      <th>Time</th>
                      <th className="num">Price range</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {t.services.map((s) => (
                      <tr key={s.id}>
                        <td className="bold">{s.name}</td>
                        <td className="muted">
                          {catalog?.repairCategories.find((c) => c.id === s.category)?.label || s.category}
                        </td>
                        <td className="muted">{s.time}</td>
                        <td className="num bold nowrap">{lkrRange(s.low, s.high)}</td>
                        <td className="right">
                          <button className="icon-btn" onClick={() => removeService(s.id)} aria-label="Remove">
                            <IconTrash size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="mb-2">Repair categories you cover</h3>
            <div className="row-wrap">
              {(catalog?.repairCategories || []).map((c) => {
                const on = t.categories.includes(c.id)
                return (
                  <button
                    key={c.id}
                    className={`chip ${on ? 'is-active' : ''}`.trim()}
                    onClick={() => saveTechnician(
                      { categories: on ? t.categories.filter((x) => x !== c.id) : [...t.categories, c.id] },
                      'Categories updated',
                    )}
                  >
                    {c.label}
                  </button>
                )
              })}
            </div>
            <p className="hint mt-2">
              Leads are matched to these categories, so keep them honest - a lead you
              cannot do costs you a reply and the customer a wait.
            </p>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------ reviews */}
      {tab === 'reviews' && (
        <div className="grid grid-detail">
          <div className="stack-sm">
            {recentReviews.length === 0 && (
              <EmptyState title="No reviews yet" body="Completed repairs invite the customer to rate your work." />
            )}
            {recentReviews.map((r) => (
              <div key={r.id} className="card">
                <div className="row-between">
                  <div className="row">
                    <Avatar initials={initialsOf(r.authorName)} size="sm" tone="copper" />
                    <div>
                      <b className="small">{r.authorName}</b>
                      <div className="tiny soft">{shortDate(r.date)}</div>
                    </div>
                  </div>
                  <Stars value={r.rating} />
                </div>
                <p className="small mt-1">{r.text}</p>
              </div>
            ))}
          </div>

          <aside className="stack">
            <div className="card center">
              <div className="price price--xl">{t.rating ? t.rating.toFixed(1) : '-'}</div>
              <Stars value={t.rating} size={17} />
              <div className="small muted mt-1">{t.reviewCount} reviews</div>
            </div>
            <div className="card">
              <h4 className="mb-1">Lifetime</h4>
              <div className="row-between small"><span className="muted">Repairs completed</span><b>{t.completedRepairs.toLocaleString()}</b></div>
              <div className="row-between small"><span className="muted">Years active</span><b>{t.yearsExperience}</b></div>
              <div className="row-between small"><span className="muted">Quotes sent</span><b>{stats.quotesSent}</b></div>
            </div>
          </aside>
        </div>
      )}

      {/* ------------------------------------------------------ quote modal -- */}
      <Modal
        open={!!quoteFor}
        onClose={() => setQuoteFor(null)}
        title="Send a quotation"
        footer={
          <>
            <Button variant="ghost" onClick={() => setQuoteFor(null)}>Cancel</Button>
            <Button variant="copper" loading={busy} onClick={sendQuote}>Send quotation</Button>
          </>
        }
      >
        {quoteFor && (
          <div className="stack">
            <div className="note">
              <b>{quoteFor.modelName}</b> - {quoteFor.problemName}.{' '}
              FixMate estimates {lkrRange(quoteFor.estimateLow, quoteFor.estimateHigh)}.
              {quoteFor.notes && <div className="small mt-1">&ldquo;{quoteFor.notes}&rdquo;</div>}
            </div>

            <Field label="Your price range" required>
              <div className="input-group">
                <input className="input" type="number" placeholder="From (LKR)"
                  value={quote.priceLow} onChange={(e) => setQuote({ ...quote, priceLow: e.target.value })} />
                <span className="muted">to</span>
                <input className="input" type="number" placeholder="To (LKR)"
                  value={quote.priceHigh} onChange={(e) => setQuote({ ...quote, priceHigh: e.target.value })} />
              </div>
            </Field>

            <Field label="Repair time">
              <input className="input" placeholder="2-4 hours"
                value={quote.timeEstimate} onChange={(e) => setQuote({ ...quote, timeEstimate: e.target.value })} />
            </Field>

            <Field label="Parts needed">
              <input className="input" placeholder="OEM+ display assembly"
                value={quote.partsNeeded} onChange={(e) => setQuote({ ...quote, partsNeeded: e.target.value })} />
            </Field>

            <Field label="When you are available">
              <input className="input" placeholder="Today after 2 PM"
                value={quote.available} onChange={(e) => setQuote({ ...quote, available: e.target.value })} />
            </Field>

            <Field label="Note to the customer">
              <textarea className="textarea" maxLength={600}
                value={quote.note} onChange={(e) => setQuote({ ...quote, note: e.target.value })} />
            </Field>
          </div>
        )}
      </Modal>

      {/* ---------------------------------------------------- service modal -- */}
      <Modal
        open={serviceOpen}
        onClose={() => setServiceOpen(false)}
        title="Add a service"
        footer={
          <>
            <Button variant="ghost" onClick={() => setServiceOpen(false)}>Cancel</Button>
            <Button variant="copper" loading={busy} onClick={addService}>Add to price list</Button>
          </>
        }
      >
        <div className="stack">
          <Field label="Service name" required>
            <input className="input" placeholder="Display replacement"
              value={service.name} onChange={(e) => setService({ ...service, name: e.target.value })} />
          </Field>
          <Field label="Repair category">
            <select className="select" value={service.category}
              onChange={(e) => setService({ ...service, category: e.target.value })}>
              {(catalog?.repairCategories || []).map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Price range">
            <div className="input-group">
              <input className="input" type="number" placeholder="From (LKR)"
                value={service.low} onChange={(e) => setService({ ...service, low: e.target.value })} />
              <span className="muted">to</span>
              <input className="input" type="number" placeholder="To (LKR)"
                value={service.high} onChange={(e) => setService({ ...service, high: e.target.value })} />
            </div>
          </Field>
          <Field label="Typical time">
            <input className="input" placeholder="2 hours"
              value={service.time} onChange={(e) => setService({ ...service, time: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
