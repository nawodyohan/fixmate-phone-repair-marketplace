/**
 * Request detail - where the customer compares quotations side by side
 * (module 6.7) and follows the repair through to a review (module 6.6).
 */

import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get, patch, post } from '../../lib/api'
import {
  Avatar, Badge, Button, EmptyState, Field, Loading, Modal, RatingLine, StatusBadge,
} from '../../components/ui'
import {
  IconArrowLeft, IconCheck, IconChat, IconShield, IconClock, IconPin, categoryIcon,
} from '../../components/ui/Icons'
import { initialsOf, km, lkr, lkrRange, shortDate, timeAgo } from '../../utils/format'
import type { Estimate, Quotation, RepairRequest } from '../../types'

type Payload = { request: RepairRequest; quotations: Quotation[]; estimate: Estimate }

const STEPS: { status: string; label: string; note: string }[] = [
  { status: 'open', label: 'Request sent', note: 'Nearby technicians have been notified' },
  { status: 'quoted', label: 'Quotations received', note: 'Compare price, time and parts' },
  { status: 'in_progress', label: 'Repair in progress', note: 'Your technician is working on it' },
  { status: 'completed', label: 'Completed', note: 'Rate the repair to help others' },
]

export default function RequestDetail() {
  const { id = '' } = useParams()
  const { user, toast } = useApp()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useAsync(
    () => get<Payload>(`/api/requests/${id}`),
    [id],
  )

  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quote, setQuote] = useState({
    priceLow: '', priceHigh: '', timeEstimate: '', partsNeeded: '', available: '', note: '',
  })
  const [busy, setBusy] = useState(false)

  if (loading) return <div className="page"><Loading /></div>
  if (error || !data) return <div className="page"><EmptyState title="Request not found" body={error || ''} /></div>

  const { request: r, quotations, estimate } = data
  const isOwner = user?.id === r.customerId
  const isTechnician = user?.role === 'technician'
  const myQuote = quotations.find((q) => q.technicianId === user?.technicianId)
  const accepted = quotations.find((q) => q.status === 'accepted')

  const currentStepIndex = (() => {
    if (r.status === 'completed') return 3
    if (r.status === 'in_progress') return 2
    if (r.status === 'quoted') return 1
    return 0
  })()

  async function act(fn: () => Promise<unknown>, okMessage: string) {
    setBusy(true)
    try {
      await fn()
      toast(okMessage, 'ok')
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  const acceptQuote = (q: Quotation) =>
    act(() => patch(`/api/quotations/${q.id}`, { action: 'accept' }), `Accepted ${q.technicianName}`)

  const declineQuote = (q: Quotation) =>
    act(() => patch(`/api/quotations/${q.id}`, { action: 'decline' }), 'Quotation declined')

  const setStatus = (status: string, message: string) =>
    act(() => patch(`/api/requests/${r.id}`, { status }), message)

  async function submitQuote() {
    if (!quote.priceLow || !quote.priceHigh) {
      toast('Enter both ends of your price range', 'err')
      return
    }
    setBusy(true)
    try {
      await post(`/api/requests/${r.id}/quotations`, {
        ...quote,
        priceLow: Number(quote.priceLow),
        priceHigh: Number(quote.priceHigh),
      })
      toast('Quotation sent to the customer', 'ok')
      setQuoteOpen(false)
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2">
        <IconArrowLeft size={15} /> Back
      </Button>

      <div className="grid grid-detail">
        <div className="stack">
          {/* ------------------------------------------------------- summary */}
          <div className="card card--pad-lg">
            <div className="row-between mb-2" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="row" style={{ gap: 12, minWidth: 0 }}>
                <span className="avatar avatar--copper">{categoryIcon(r.category || 'other')}</span>
                <div style={{ minWidth: 0 }}>
                  <h1 style={{ fontSize: 23 }}>{r.problemName}</h1>
                  <p className="muted">{r.brandName} {r.modelName}</p>
                </div>
              </div>
              <StatusBadge status={r.status} />
            </div>

            {r.notes && <p>{r.notes}</p>}

            {r.photos.length > 0 && (
              <div className="row-wrap mt-2">
                {r.photos.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer">
                    <img
                      src={src}
                      alt="Attachment"
                      style={{ width: 92, height: 92, objectFit: 'cover', borderRadius: 'var(--r)', border: '1px solid var(--line)' }}
                    />
                  </a>
                ))}
              </div>
            )}

            <hr className="divider" />

            <div className="grid grid-2" style={{ gap: 12 }}>
              <div>
                <div className="tiny soft">FixMate estimate</div>
                <b>{lkrRange(r.estimateLow, r.estimateHigh)}</b>
              </div>
              <div>
                <div className="tiny soft">Your budget</div>
                <b>{r.budgetLow || r.budgetHigh ? lkrRange(r.budgetLow, r.budgetHigh) : 'Not set'}</b>
              </div>
              <div>
                <div className="tiny soft">Location</div>
                <b>{r.area}</b>
              </div>
              <div>
                <div className="tiny soft">Preferred time</div>
                <b>{r.preferredTime || 'Any time'}</b>
              </div>
              <div>
                <div className="tiny soft">Typical repair time</div>
                <b>{estimate?.timeLabel}</b>
              </div>
              <div>
                <div className="tiny soft">Sent</div>
                <b>{timeAgo(r.createdAt)}</b>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------- quotations */}
          <div className="panel">
            <div className="panel-head">
              <h3>
                Quotations ({quotations.length})
                {quotations.length > 1 && !accepted && (
                  <span className="small muted" style={{ fontWeight: 400 }}> - cheapest first</span>
                )}
              </h3>
              {isTechnician && !myQuote && ['open', 'quoted'].includes(r.status) && (
                <Button size="sm" variant="copper" onClick={() => setQuoteOpen(true)}>Send a quotation</Button>
              )}
            </div>

            <div className="panel-body stack">
              {quotations.length === 0 && (
                <p className="muted small">
                  No quotations yet. Technicians nearby have been notified - most reply
                  within a couple of hours.
                </p>
              )}

              {quotations.map((q) => (
                <div
                  key={q.id}
                  className="card"
                  style={{
                    borderColor: q.status === 'accepted' ? 'var(--teal)' : undefined,
                    background: q.status === 'declined' ? 'var(--surface-2)' : undefined,
                    opacity: q.status === 'declined' || q.status === 'withdrawn' ? 0.7 : 1,
                  }}
                >
                  <div className="row-between mb-1" style={{ flexWrap: 'wrap', gap: 10 }}>
                    <div className="row" style={{ minWidth: 0 }}>
                      <Avatar initials={initialsOf(q.technicianName)} size="sm" />
                      <div style={{ minWidth: 0 }}>
                        <Link to={`/technicians/${q.technicianId}`} className="bold" style={{ color: 'var(--ink)' }}>
                          {q.technicianName}
                        </Link>
                        <div className="row-wrap" style={{ gap: 6 }}>
                          <RatingLine value={q.technicianRating || 0} />
                          {q.technicianVerified && <Badge tone="teal"><IconShield size={11} /></Badge>}
                        </div>
                      </div>
                    </div>
                    <div className="right">
                      <div className="price price--lg">{lkrRange(q.priceLow, q.priceHigh)}</div>
                      <StatusBadge status={q.status} />
                    </div>
                  </div>

                  <div className="row-wrap small muted mt-1">
                    {q.timeEstimate && <span className="row" style={{ gap: 5 }}><IconClock size={13} /> {q.timeEstimate}</span>}
                    {q.distanceKm != null && <span className="row" style={{ gap: 5 }}><IconPin size={13} /> {km(q.distanceKm)}</span>}
                    {q.available && <span>Available: {q.available}</span>}
                  </div>

                  {q.partsNeeded && (
                    <p className="small mt-1"><b>Parts:</b> {q.partsNeeded}</p>
                  )}
                  {q.note && <p className="small muted mt-1">{q.note}</p>}

                  {isOwner && q.status === 'pending' && !accepted && (
                    <div className="btn-row mt-2">
                      <Button size="sm" variant="teal" loading={busy} onClick={() => acceptQuote(q)}>
                        <IconCheck size={14} /> Accept this quote
                      </Button>
                      <Link to={`/messages?technician=${q.technicianId}&request=${r.id}`} className="btn btn--sm btn--outline">
                        <IconChat size={14} /> Ask a question
                      </Link>
                      <Button size="sm" variant="ghost" loading={busy} onClick={() => declineQuote(q)}>
                        Decline
                      </Button>
                    </div>
                  )}

                  {q.status === 'accepted' && (
                    <div className="note note--teal mt-2">
                      You accepted this quotation. Contact the technician to arrange the repair.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ------------------------------------------ technician job actions */}
          {isTechnician && r.assignedTechnicianId === user?.technicianId && (
            <div className="card">
              <h3 className="mb-2">Update the customer</h3>
              <div className="btn-row">
                {r.status !== 'in_progress' && (
                  <Button variant="teal" loading={busy} onClick={() => setStatus('in_progress', 'Marked as in progress')}>
                    Mark as in progress
                  </Button>
                )}
                {r.status !== 'completed' && (
                  <Button variant="copper" loading={busy} onClick={() => setStatus('completed', 'Marked as complete')}>
                    Mark repair complete
                  </Button>
                )}
                <Link to={`/messages?technician=${user?.technicianId}&request=${r.id}`} className="btn btn--outline">
                  <IconChat size={15} /> Message customer
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------------- sidebar */}
        <aside className="stack">
          <div className="card">
            <h4 className="mb-2">Progress</h4>
            <div className="timeline">
              {STEPS.map((s, i) => (
                <div
                  key={s.status}
                  className={`tl-item ${i < currentStepIndex ? 'is-done' : i === currentStepIndex ? 'is-current' : ''}`.trim()}
                >
                  <div className="tl-rail">
                    <span className="tl-dot" />
                    {i < STEPS.length - 1 && <span className="tl-bar" />}
                  </div>
                  <div className="tl-body">
                    <div className="tl-title">{s.label}</div>
                    <div className="tl-meta">{s.note}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isOwner && (
            <div className="card stack-sm">
              <h4>Actions</h4>
              <Link to="/messages" className="btn btn--outline btn--block">
                <IconChat size={15} /> Open messages
              </Link>
              {accepted && r.status === 'in_progress' && (
                <Button variant="teal" block loading={busy} onClick={() => setStatus('completed', 'Marked as complete')}>
                  Repair is finished
                </Button>
              )}
              {r.status === 'completed' && accepted && (
                <Link to={`/technicians/${accepted.technicianId}`} className="btn btn--copper btn--block">
                  Rate this repair
                </Link>
              )}
              {['open', 'quoted'].includes(r.status) && (
                <Button variant="ghost" block loading={busy} onClick={() => setStatus('cancelled', 'Request cancelled')}>
                  Cancel this request
                </Button>
              )}
            </div>
          )}

          <div className="card">
            <div className="tiny soft">Request reference</div>
            <div className="mono">{r.id}</div>
            <div className="tiny soft mt-1">Created {shortDate(r.createdAt)}</div>
          </div>

          {quotations.length > 1 && (
            <div className="note">
              <b>Cheapest is not always best.</b> Compare the part quality and the
              warranty in each quote, not only the price - a copy display fitted
              cheaply can cost more within a year.
            </div>
          )}
        </aside>
      </div>

      {/* quotation modal */}
      <Modal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title="Send a quotation"
        footer={
          <>
            <Button variant="ghost" onClick={() => setQuoteOpen(false)}>Cancel</Button>
            <Button variant="copper" loading={busy} onClick={submitQuote}>Send quotation</Button>
          </>
        }
      >
        <div className="stack">
          <div className="note">
            {r.modelName} - {r.problemName}. FixMate estimates {lkrRange(r.estimateLow, r.estimateHigh)}
            {r.budgetLow ? `, customer budget ${lkrRange(r.budgetLow, r.budgetHigh)}` : ''}.
          </div>

          <Field label="Your price range" required>
            <div className="input-group">
              <input
                className="input" type="number" placeholder="From (LKR)"
                value={quote.priceLow} onChange={(e) => setQuote({ ...quote, priceLow: e.target.value })}
              />
              <span className="muted">to</span>
              <input
                className="input" type="number" placeholder="To (LKR)"
                value={quote.priceHigh} onChange={(e) => setQuote({ ...quote, priceHigh: e.target.value })}
              />
            </div>
          </Field>

          <Field label="Repair time" hint="For example: 2 hours, same day, 2-3 days.">
            <input
              className="input" value={quote.timeEstimate}
              onChange={(e) => setQuote({ ...quote, timeEstimate: e.target.value })}
            />
          </Field>

          <Field label="Parts needed">
            <input
              className="input" value={quote.partsNeeded}
              placeholder="OEM+ display assembly, adhesive"
              onChange={(e) => setQuote({ ...quote, partsNeeded: e.target.value })}
            />
          </Field>

          <Field label="When you are available">
            <input
              className="input" value={quote.available}
              placeholder="Walk in today before 6 PM"
              onChange={(e) => setQuote({ ...quote, available: e.target.value })}
            />
          </Field>

          <Field label="Note to the customer" hint="What is included, the warranty you give, anything you need to check first.">
            <textarea
              className="textarea" value={quote.note}
              onChange={(e) => setQuote({ ...quote, note: e.target.value })}
              maxLength={600}
            />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
