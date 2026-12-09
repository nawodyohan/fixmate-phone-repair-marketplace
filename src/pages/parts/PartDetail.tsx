/** Spare part detail with the supplier, the warranty and cheaper alternatives. */

import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get } from '../../lib/api'
import { Badge, Button, EmptyState, Loading, RatingLine } from '../../components/ui'
import {
  IconArrowLeft, IconPhone, IconPin, IconShield, IconClock, IconStore,
} from '../../components/ui/Icons'
import { km, lkr, QUALITY_LABEL, QUALITY_TONE, telLink, mapsLink } from '../../utils/format'
import type { Part, Supplier } from '../../types'

const QUALITY_NOTE: Record<string, string> = {
  original: 'Made by the phone manufacturer or their service programme. Highest price, best colour and touch match, longest warranty.',
  oem_plus: 'Made by the same factories that supply manufacturers, sold without the brand. Close to original at a lower price.',
  copy: 'Third-party compatible part. Cheapest option - expect small differences in brightness, colour or touch feel.',
  refurbished: 'An original part that has been repaired or re-laminated. Good value, may carry light cosmetic marks.',
}

export default function PartDetail() {
  const { id = '' } = useParams()
  const { area, isSaved, toggleSaved } = useApp()
  const navigate = useNavigate()

  const { data, loading, error } = useAsync(
    () => get<{ part: Part; supplier: Supplier | null; alternatives: Part[] }>(`/api/parts/${id}`),
    [id],
  )

  if (loading) return <div className="page"><Loading /></div>
  if (error || !data) return <div className="page"><EmptyState title="Spare part not found" body={error || ''} /></div>

  const { part, supplier, alternatives } = data
  const cheaper = alternatives.filter((a) => a.price < part.price).sort((a, b) => a.price - b.price)

  return (
    <div className="page">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2">
        <IconArrowLeft size={15} /> Back to parts
      </Button>

      <div className="grid grid-detail">
        <div className="stack">
          <div className="card card--pad-lg">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <h1 style={{ fontSize: 26 }}>{part.name}</h1>
                <div className="row-wrap mt-2">
                  <Badge tone={QUALITY_TONE[part.quality]}>{QUALITY_LABEL[part.quality]}</Badge>
                  <Badge tone={part.inStock ? 'teal' : 'red'}>
                    {part.inStock ? `${part.stock} in stock` : 'Out of stock'}
                  </Badge>
                  {part.warrantyMonths > 0 && (
                    <Badge><IconShield size={11} /> {part.warrantyMonths} month warranty</Badge>
                  )}
                </div>
              </div>
              <button
                className={`icon-btn ${isSaved('part', part.id) ? 'is-on' : ''}`.trim()}
                onClick={() => toggleSaved('part', part.id)}
                aria-label="Save part"
              >
                ♥
              </button>
            </div>

            <p className="mt-2">{part.note}</p>

            <hr className="divider" />

            <h4 className="mb-1">What {QUALITY_LABEL[part.quality]} means</h4>
            <p className="small muted">{QUALITY_NOTE[part.quality]}</p>
          </div>

          <div className="panel">
            <div className="panel-head"><h3>Compatible phone models</h3></div>
            <div className="panel-body">
              <div className="row-wrap">
                {(part.compatibleModels || []).map((m) => <Badge key={m}>{m}</Badge>)}
              </div>
              <p className="hint mt-2">
                Always confirm the flex revision with your technician before ordering -
                the same model can ship with two different connectors.
              </p>
            </div>
          </div>

          {alternatives.length > 0 && (
            <div className="panel">
              <div className="panel-head">
                <h3>Other options for the same repair</h3>
                {cheaper.length > 0 && <Badge tone="teal">Save up to {lkr(part.price - cheaper[0].price)}</Badge>}
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th>Quality</th>
                      <th>Supplier</th>
                      <th className="num">Price</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {alternatives.map((a) => (
                      <tr key={a.id}>
                        <td className="bold">{a.name}</td>
                        <td><Badge tone={QUALITY_TONE[a.quality]}>{QUALITY_LABEL[a.quality]}</Badge></td>
                        <td className="muted small">{a.supplierName}</td>
                        <td className="num bold nowrap">{lkr(a.price)}</td>
                        <td className="right">
                          <Link to={`/parts/${a.id}`} className="btn btn--sm btn--ghost">View</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <aside className="stack">
          <div className="card">
            <div className="tiny soft">Price</div>
            <div className="price price--xl">{lkr(part.price)}</div>
            <div className="price-note mb-2">
              Part only. Fitting is charged separately by your technician.
            </div>
            <Link to={`/technicians?category=${part.category === 'battery' ? 'battery' : 'display'}`} className="btn btn--copper btn--block">
              Find someone to fit it
            </Link>
          </div>

          {supplier && (
            <div className="card stack-sm">
              <div className="row">
                <span className="avatar avatar--sm"><IconStore size={16} /></span>
                <div style={{ minWidth: 0 }}>
                  <div className="bold truncate">{supplier.name}</div>
                  <RatingLine value={supplier.rating} count={supplier.reviewCount} />
                </div>
              </div>
              {supplier.verified && <Badge tone="teal"><IconShield size={11} /> Verified supplier</Badge>}
              <div className="row small muted" style={{ gap: 7 }}>
                <IconPin size={14} className="ic" /> {supplier.area} - {km(part.distanceKm)}
              </div>
              <div className="row small muted" style={{ gap: 7 }}>
                <IconClock size={14} className="ic" /> {supplier.hours}
              </div>
              <div className="row mt-1" style={{ gap: 8 }}>
                <a className="btn btn--outline btn--sm" style={{ flex: 1 }} href={telLink(supplier.phone)}>
                  <IconPhone size={14} /> Call shop
                </a>
                <a className="btn btn--outline btn--sm" style={{ flex: 1 }} href={mapsLink(supplier.lat, supplier.lng, supplier.name)} target="_blank" rel="noreferrer">
                  Directions
                </a>
              </div>
            </div>
          )}

          <div className="note note--amber">
            Ask the supplier to test the part in front of you before payment.
            Most shops in the market will do this without complaint.
          </div>
        </aside>
      </div>
    </div>
  )
}
