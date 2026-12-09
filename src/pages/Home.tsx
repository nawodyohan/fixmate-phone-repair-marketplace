/**
 * Home screen - "What's wrong with your phone?" (concept document, section 7).
 * The five quick actions are the app's front door.
 */

import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAsync } from '../utils/useAsync'
import { get } from '../lib/api'
import { Badge, Button, RatingLine, SkeletonCard, Avatar, Stat } from '../components/ui'
import {
  IconWrench, IconPhone, IconChip, IconMoney, IconPin, IconArrowRight,
  IconShield, IconClock, IconChat, categoryIcon,
} from '../components/ui/Icons'
import { km, lkrRange } from '../utils/format'
import type { Paged, Technician } from '../types'

const QUICK_ACTIONS = [
  { to: '/technicians', label: 'Find a Technician', icon: <IconWrench />, sub: 'Verified shops near you' },
  { to: '/diagnose', label: 'Diagnose My Phone', icon: <IconPhone />, sub: 'Four quick questions' },
  { to: '/parts', label: 'Find Spare Parts', icon: <IconChip />, sub: 'Price, quality and stock' },
  { to: '/diagnose', label: 'Check Repair Cost', icon: <IconMoney />, sub: 'Before you contact anyone' },
  { to: '/technicians?sort=distance', label: 'Nearby Repair Shops', icon: <IconPin />, sub: 'Sorted by distance' },
]

export default function Home() {
  const { area, catalog, user } = useApp()
  const navigate = useNavigate()

  const { data, loading } = useAsync(
    () => get<Paged<Technician>>('/api/technicians', {
      lat: area.lat, lng: area.lng, sort: 'relevance', perPage: 3, available: true,
    }),
    [area.lat, area.lng],
  )

  const commonProblems = (catalog?.problems || []).filter((p) =>
    ['display', 'battery', 'not-charging', 'water', 'software', 'camera'].includes(p.id))

  return (
    <>
      {/* ------------------------------------------------------------ hero */}
      <section style={{ background: 'var(--surface)', borderBottom: '1px solid var(--line)' }}>
        <div className="page" style={{ paddingTop: 44, paddingBottom: 36 }}>
          <div className="grid grid-detail" style={{ gap: 36 }}>
            <div>
              <div className="page-head" style={{ marginBottom: 18 }}>
                <div className="eyebrow">Diagnose. Estimate. Repair.</div>
                <h1>What&apos;s wrong with your phone?</h1>
                <p className="lede">
                  Tell FixMate the brand, the model and the fault. You get an honest price
                  range before you contact anyone, then a short list of verified technicians
                  near {area.name.split(' - ').pop()} ranked by distance, rating and price.
                </p>
              </div>

              <div className="btn-row">
                <Button size="lg" variant="copper" onClick={() => navigate('/diagnose')}>
                  Start diagnosis <IconArrowRight size={16} />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate('/technicians')}>
                  Browse technicians
                </Button>
              </div>

              <div className="row-wrap mt-3">
                <Badge tone="teal"><IconShield size={13} /> Verified technicians</Badge>
                <Badge tone="copper"><IconMoney size={13} /> Transparent pricing</Badge>
                <Badge tone="amber"><IconClock size={13} /> Compare quotes first</Badge>
              </div>
            </div>

            {/* quick actions */}
            <div className="stack-sm">
              {QUICK_ACTIONS.map((a) => (
                <Link key={a.label} to={a.to} className="card card--link card--tight row" style={{ gap: 13 }}>
                  <span className="avatar avatar--sm avatar--copper">{a.icon}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span className="bold" style={{ display: 'block', fontSize: 14.5 }}>{a.label}</span>
                    <span className="tiny muted">{a.sub}</span>
                  </span>
                  <IconArrowRight size={15} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="page">
        {/* ------------------------------------------------ common problems */}
        <section className="mb-2">
          <div className="section-title">
            <h2>Common faults</h2>
            <Link to="/diagnose" className="small">See all 15 faults</Link>
          </div>
          <div className="grid grid-3">
            {commonProblems.map((p) => (
              <Link
                key={p.id}
                to={`/diagnose?problem=${p.id}`}
                className="card card--link"
              >
                <div className="row mb-1">
                  <span style={{ color: 'var(--copper)' }}>{categoryIcon(p.category)}</span>
                  <span className="card-title">{p.name}</span>
                </div>
                <p className="small muted clamp-2">{p.description}</p>
                <div className="row mt-2 small">
                  <span className="muted">From</span>
                  <b>{lkrRange(p.basePartLow + p.baseLabour, null)}</b>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* --------------------------------------------- top rated nearby */}
        <section className="mt-3">
          <div className="section-title">
            <h2>Top rated near you</h2>
            <Link to="/technicians" className="small">See all technicians</Link>
          </div>

          <div className="grid grid-3">
            {loading && [0, 1, 2].map((i) => <SkeletonCard key={i} />)}
            {data?.items.map((t) => (
              <Link key={t.id} to={`/technicians/${t.id}`} className="card card--link">
                <div className="row mb-2">
                  <Avatar initials={t.initials} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="card-title truncate">{t.shopName}</div>
                    <div className="tiny muted truncate">{t.area}</div>
                  </div>
                  {t.verified && <Badge tone="teal"><IconShield size={12} /></Badge>}
                </div>
                <RatingLine value={t.rating} count={t.reviewCount} />
                <p className="small muted clamp-2 mt-1">{t.about}</p>
                <hr className="divider" style={{ margin: '13px 0' }} />
                <div className="row-between small">
                  <span className="muted">{km(t.distanceKm)}</span>
                  <b>{lkrRange(t.serviceChargeLow, t.serviceChargeHigh)}</b>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ----------------------------------------------------- how it works */}
        <section className="mt-3">
          <div className="section-title"><h2>How FixMate works</h2></div>
          <div className="grid grid-4">
            {[
              { n: 1, t: 'Describe the fault', d: 'Pick your brand, model and what is wrong. Add a photo if it helps.' },
              { n: 2, t: 'See the price first', d: 'An instant estimate for parts and labour, before you talk to anybody.' },
              { n: 3, t: 'Compare quotations', d: 'Nearby technicians respond with a price, a time and the parts needed.' },
              { n: 4, t: 'Choose and rate', d: 'Pick the quote you trust, then rate the repair so others can choose well.' },
            ].map((s) => (
              <div key={s.n} className="card">
                <div className="step-dot is-active" style={{ background: 'var(--copper)', color: '#fff', borderColor: 'var(--copper)' }}>
                  {s.n}
                </div>
                <h4 className="mt-1">{s.t}</h4>
                <p className="small muted mt-1">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ----------------------------------------------------- social proof */}
        <section className="mt-3">
          <div className="grid grid-4">
            <Stat k="Technicians listed" v="12" d="across 5 districts" tone="teal" />
            <Stat k="Spare parts tracked" v="35" d="with live stock levels" />
            <Stat k="Faults covered" v="15" d="from display to motherboard" />
            <Stat k="Average response" v="2 hrs" d="to the first quotation" tone="copper" />
          </div>
        </section>

        {/* -------------------------------------------------------- for techs */}
        {(!user || user.role === 'customer') && (
          <section className="mt-3">
            <div className="card card--pad-lg" style={{ background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 18 }}>
                <div style={{ maxWidth: '52ch' }}>
                  <h2 style={{ color: '#fff' }}>Are you a repair technician?</h2>
                  <p style={{ color: 'rgba(255,255,255,.75)', marginTop: 8 }}>
                    List your shop, set your repair categories and prices, and receive
                    qualified leads from customers who already know what is wrong with
                    their phone and what it should cost.
                  </p>
                </div>
                <div className="btn-row">
                  <Link to="/register?role=technician" className="btn btn--copper btn--lg">
                    Join as a technician
                  </Link>
                  <Link to="/register?role=supplier" className="btn btn--outline btn--lg" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.35)' }}>
                    Sell spare parts
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ----------------------------------------------------- social impact */}
        <section className="mt-3">
          <div className="grid grid-3">
            {[
              { icon: <IconShield />, t: 'Less e-waste', d: 'Every repair that happens instead of a replacement keeps a phone out of the bin.' },
              { icon: <IconWrench />, t: 'Local livelihoods', d: 'Independent technicians get visibility they cannot buy on their own.' },
              { icon: <IconChat />, t: 'Fair pricing', d: 'Published estimates and compared quotations make overcharging hard.' },
            ].map((x) => (
              <div key={x.t} className="card">
                <span className="avatar avatar--sm" style={{ marginBottom: 10 }}>{x.icon}</span>
                <h4>{x.t}</h4>
                <p className="small muted mt-1">{x.d}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
