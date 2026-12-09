/**
 * Technician profile - module 6.5 and 6.6.
 * Everything a customer needs to choose: what they repair and for how much,
 * how customers rated the four quality dimensions, and three ways to contact.
 */

import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get, post } from '../../lib/api'
import {
  Avatar, Badge, Button, EmptyState, Field, Loading, Modal, RatingLine, Stars, Stat,
} from '../../components/ui'
import {
  IconShield, IconChat, IconPhone, IconPin, IconClock, IconCheck, IconArrowLeft,
} from '../../components/ui/Icons'
import MapPlate from '../../components/MapPlate'
import { initialsOf, km, lkrRange, shortDate, telLink, whatsappLink, mapsLink } from '../../utils/format'
import type { Review, Technician } from '../../types'

type Payload = {
  technician: Technician
  reviews: Review[]
  stats: { completedHere: number; breakdown: Record<string, number> }
}

const BREAKDOWN_LABELS: Record<string, string> = {
  repairQuality: 'Repair quality',
  serviceQuality: 'Service quality',
  priceSatisfaction: 'Price satisfaction',
  timeTaken: 'Time taken',
}

export default function TechnicianDetail() {
  const { id = '' } = useParams()
  const { area, catalog, user, isSaved, toggleSaved, toast } = useApp()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useAsync(
    () => get<Payload>(`/api/technicians/${id}`, { lat: area.lat, lng: area.lng }),
    [id, area.lat, area.lng],
  )

  const [reviewOpen, setReviewOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [scores, setScores] = useState({ repairQuality: 5, serviceQuality: 5, priceSatisfaction: 4, timeTaken: 5 })
  const [saving, setSaving] = useState(false)

  if (loading) return <div className="page"><Loading label="Loading profile" /></div>
  if (error || !data) return <div className="page"><EmptyState title="Technician not found" body={error || ''} /></div>

  const t = data.technician

  async function submitReview() {
    setSaving(true)
    try {
      await post(`/api/technicians/${id}/reviews`, { rating, text, ...scores })
      toast('Thanks - your review is published', 'ok')
      setReviewOpen(false)
      setText('')
      reload()
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setSaving(false)
    }
  }

  function messageTechnician() {
    if (!user) {
      navigate('/login', { state: { from: `/technicians/${id}` } })
      return
    }
    navigate(`/messages?technician=${id}`)
  }

  return (
    <div className="page page--wide">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2">
        <IconArrowLeft size={15} /> Back
      </Button>

      <div className="grid grid-detail">
        {/* ------------------------------------------------------- main column */}
        <div className="stack">
          <div className="card card--pad-lg">
            <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
              <Avatar initials={t.initials} size="lg" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row-wrap" style={{ gap: 8 }}>
                  <h1 style={{ fontSize: 26 }}>{t.shopName}</h1>
                  {t.verified && <Badge tone="teal"><IconShield size={12} /> Verified</Badge>}
                  <Badge tone={t.available ? 'teal' : 'default'}>{t.available ? 'Available now' : 'Busy'}</Badge>
                </div>
                <p className="muted mt-1">{t.name} - {t.yearsExperience} years experience</p>
                <div className="row-wrap mt-1">
                  <RatingLine value={t.rating} count={t.reviewCount} />
                  <span className="small muted">- {t.completedRepairs.toLocaleString()} repairs completed</span>
                </div>
              </div>
              <button
                className={`icon-btn ${isSaved('technician', t.id) ? 'is-on' : ''}`.trim()}
                onClick={() => toggleSaved('technician', t.id)}
                aria-label="Save technician"
              >
                ♥
              </button>
            </div>

            <p className="mt-2">{t.about}</p>

            <div className="row-wrap mt-2">
              {t.categories.map((c) => (
                <Badge key={c} tone="copper">
                  {catalog?.repairCategories.find((x) => x.id === c)?.label || c}
                </Badge>
              ))}
            </div>
          </div>

          {/* services and prices */}
          <div className="panel">
            <div className="panel-head"><h3>Repair services and prices</h3></div>
            {t.services.length === 0 ? (
              <div className="panel-body">
                <p className="muted small">
                  This technician has not published a price list yet. Send a repair request
                  and they will quote for your specific fault.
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
                    </tr>
                  </thead>
                  <tbody>
                    {t.services.map((s) => (
                      <tr key={s.id}>
                        <td className="bold">{s.name}</td>
                        <td className="muted">
                          {catalog?.repairCategories.find((x) => x.id === s.category)?.label || s.category}
                        </td>
                        <td className="muted">{s.time}</td>
                        <td className="num bold nowrap">{lkrRange(s.low, s.high)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ratings breakdown */}
          {t.reviewCount > 0 && (
            <div className="card">
              <h3 className="mb-2">What customers rate</h3>
              <div className="grid grid-2" style={{ gap: 14 }}>
                {Object.entries(data.stats.breakdown).map(([key, value]) => (
                  <div key={key}>
                    <div className="row-between small mb-1">
                      <span className="muted">{BREAKDOWN_LABELS[key] || key}</span>
                      <b>{value.toFixed(1)}</b>
                    </div>
                    <div className="meter"><i style={{ width: `${(value / 5) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* reviews */}
          <div className="panel">
            <div className="panel-head">
              <h3>Customer reviews ({data.reviews.length})</h3>
              {user?.role === 'customer' && (
                <Button size="sm" variant="outline" onClick={() => setReviewOpen(true)}>Write a review</Button>
              )}
            </div>
            <div className="panel-body stack">
              {data.reviews.length === 0 && (
                <p className="muted small">No reviews yet. Be the first to rate this technician.</p>
              )}
              {data.reviews.map((r) => (
                <div key={r.id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 14 }}>
                  <div className="row-between">
                    <div className="row">
                      <Avatar initials={initialsOf(r.authorName)} size="sm" tone="copper" />
                      <div>
                        <div className="bold small">{r.authorName}</div>
                        <div className="tiny soft">{shortDate(r.date)}</div>
                      </div>
                    </div>
                    <div className="right">
                      <Stars value={r.rating} />
                      {r.verified && <div className="tiny" style={{ color: 'var(--teal)' }}><IconCheck size={11} /> Verified repair</div>}
                    </div>
                  </div>
                  <p className="small mt-1">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ---------------------------------------------------------- sidebar */}
        <aside className="stack">
          <div className="card">
            <div className="tiny soft">Typical service charge</div>
            <div className="price price--lg">{lkrRange(t.serviceChargeLow, t.serviceChargeHigh)}</div>
            <div className="price-note mb-2">Final price depends on the fault and the part chosen.</div>

            <div className="stack-sm">
              <Button variant="copper" block onClick={() => navigate('/requests/new')}>
                Request a repair
              </Button>
              <Button variant="outline" block onClick={messageTechnician}>
                <IconChat size={15} /> Chat on FixMate
              </Button>
              <div className="row" style={{ gap: 8 }}>
                <a className="btn btn--outline" style={{ flex: 1 }} href={telLink(t.phone)}>
                  <IconPhone size={15} /> Call
                </a>
                <a
                  className="btn btn--outline"
                  style={{ flex: 1 }}
                  href={whatsappLink(t.whatsapp, `Hello ${t.shopName}, I found you on FixMate.`)}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="card stack-sm">
            <div className="row small" style={{ gap: 8 }}>
              <IconPin size={15} className="ic" />
              <span>{t.area}, {t.city} - {km(t.distanceKm)}</span>
            </div>
            <div className="row small" style={{ gap: 8 }}>
              <IconClock size={15} className="ic" />
              <span>{t.workingHours}</span>
            </div>
            <a className="btn btn--ghost btn--sm mt-1" href={mapsLink(t.lat, t.lng, t.shopName)} target="_blank" rel="noreferrer">
              Get directions
            </a>
          </div>

          <MapPlate
            you={{ lat: area.lat, lng: area.lng, label: 'You' }}
            points={[{ lat: t.lat, lng: t.lng, label: t.shopName }]}
            height={200}
          />

          <div className="grid grid-2" style={{ gap: 10 }}>
            <Stat k="Rating" v={t.rating ? t.rating.toFixed(1) : '-'} d={`${t.reviewCount} reviews`} />
            <Stat k="Repairs" v={t.completedRepairs.toLocaleString()} d="lifetime" />
          </div>

          <div className="note">
            Found a problem with this technician?{' '}
            <Link to="/profile">Report them</Link> and FixMate will review the account.
          </div>
        </aside>
      </div>

      {/* review modal */}
      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title={`Rate ${t.shopName}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReviewOpen(false)}>Cancel</Button>
            <Button variant="copper" loading={saving} onClick={submitReview}>Publish review</Button>
          </>
        }
      >
        <div className="stack">
          <Field label="Overall rating">
            <div className="row">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  className="icon-btn"
                  style={{ color: n <= rating ? 'var(--amber)' : 'var(--line-strong)', fontSize: 20 }}
                  onClick={() => setRating(n)}
                  aria-label={`${n} stars`}
                >
                  ★
                </button>
              ))}
            </div>
          </Field>

          {Object.keys(BREAKDOWN_LABELS).map((key) => (
            <Field key={key} label={BREAKDOWN_LABELS[key]}>
              <select
                className="select"
                value={scores[key as keyof typeof scores]}
                onChange={(e) => setScores((s) => ({ ...s, [key]: Number(e.target.value) }))}
              >
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} - {['Very poor', 'Poor', 'Fair', 'Good', 'Excellent'][n - 1]}</option>)}
              </select>
            </Field>
          ))}

          <Field label="Your review" hint="What was repaired, how long it took and whether the price was fair.">
            <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
