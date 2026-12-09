/**
 * Module 6.2 and 6.3 - the four-step diagnose flow and the cost estimate.
 *
 *   1. Brand   2. Model   3. Problem   4. Photo and notes  ->  Estimate
 *
 * The estimate screen is the point of the whole app: a customer sees a
 * transparent price band before contacting anybody, together with the
 * technicians who handle that fault and the parts the repair will need.
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { post } from '../../lib/api'
import {
  Avatar, Badge, Button, EmptyState, Loading, OptionButton, RatingLine, SearchInput,
} from '../../components/ui'
import {
  IconArrowLeft, IconArrowRight, IconCheck, IconShield, IconPhone, categoryIcon,
} from '../../components/ui/Icons'
import { km, lkr, lkrRange, QUALITY_LABEL } from '../../utils/format'
import type { Estimate, Part, Technician } from '../../types'

type Step = 1 | 2 | 3 | 4 | 5

const STEP_LABELS = ['Brand', 'Model', 'Problem', 'Details', 'Estimate']

export default function Diagnose() {
  const { catalog, area, user, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [step, setStep] = useState<Step>(1)
  const [brandId, setBrandId] = useState('')
  const [modelId, setModelId] = useState('')
  const [problemId, setProblemId] = useState('')
  const [notes, setNotes] = useState('')
  const [photos, setPhotos] = useState<string[]>([])
  const [modelSearch, setModelSearch] = useState('')

  const [result, setResult] = useState<
    { estimate: Estimate; technicians: Technician[]; parts: Part[] } | null
  >(null)
  const [loading, setLoading] = useState(false)

  /* A fault can be pre-selected from the home screen. */
  useEffect(() => {
    const preset = params.get('problem')
    if (preset && catalog?.problems.some((p) => p.id === preset)) setProblemId(preset)
  }, [params, catalog])

  const models = useMemo(() => {
    const list = (catalog?.models || []).filter((m) => m.brandId === brandId)
    if (!modelSearch.trim()) return list
    const q = modelSearch.toLowerCase()
    return list.filter((m) => m.name.toLowerCase().includes(q))
  }, [catalog, brandId, modelSearch])

  if (!catalog) return <div className="page"><Loading label="Loading the catalogue" /></div>

  /* ------------------------------------------------------------ estimate -- */

  async function runEstimate() {
    setLoading(true)
    try {
      const res = await post<{ estimate: Estimate; technicians: Technician[]; parts: Part[] }>(
        '/api/estimate',
        { problemId, modelId, lat: area.lat, lng: area.lng, area: area.name },
      )
      setResult(res)
      setStep(5)
    } catch {
      toast('Could not work out an estimate - is the server running?', 'err')
    } finally {
      setLoading(false)
    }
  }

  /* --------------------------------------------------------------- photo -- */

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      toast('Please choose an image under 4 MB', 'err')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setPhotos((list) => [...list, String(reader.result)].slice(0, 4))
    reader.readAsDataURL(file)
  }

  /* ------------------------------------------------------- request hand-off */

  function startRequest() {
    if (!user) {
      toast('Create an account to send this to technicians')
      navigate('/login', { state: { from: '/requests/new' } })
      return
    }
    const query = new URLSearchParams({ brandId, modelId, problemId })
    if (notes) query.set('notes', notes)
    navigate(`/requests/new?${query.toString()}`)
  }

  const canContinue =
    (step === 1 && brandId) || (step === 2 && modelId) || (step === 3 && problemId) || step === 4

  /* ------------------------------------------------------------- render --- */

  return (
    <div className="page page--narrow">
      <div className="page-head">
        <div className="eyebrow">Diagnose</div>
        <h1>What&apos;s wrong with your phone?</h1>
        <p className="lede">
          Four quick questions and you will see what this repair should cost in
          {' '}{area.name.split(' - ').pop()} - before you contact any technician.
        </p>
      </div>

      {/* step rail */}
      <div className="steps">
        {STEP_LABELS.map((label, i) => {
          const n = (i + 1) as Step
          return (
            <div
              key={label}
              className={`step ${step === n ? 'is-active' : step > n ? 'is-done' : ''}`.trim()}
            >
              <span className="step-dot">{step > n ? <IconCheck size={13} /> : n}</span>
              <span className="step-label">{label}</span>
              {i < STEP_LABELS.length - 1 && <span className="step-line" />}
            </div>
          )
        })}
      </div>

      {/* ------------------------------------------------------ step 1 brand */}
      {step === 1 && (
        <div className="card card--pad-lg">
          <h3 className="mb-2">Which brand is your phone?</h3>
          <div className="option-grid grid-2" style={{ display: 'grid' }}>
            {catalog.brands.map((b) => (
              <OptionButton
                key={b.id}
                selected={brandId === b.id}
                title={b.name}
                onClick={() => { setBrandId(b.id); setModelId(''); setStep(2) }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------ step 2 model */}
      {step === 2 && (
        <div className="card card--pad-lg">
          <div className="row-between mb-2">
            <h3>Which model?</h3>
            <Badge tone="copper">{catalog.brands.find((b) => b.id === brandId)?.name}</Badge>
          </div>
          {models.length > 6 && (
            <div className="mb-2">
              <SearchInput value={modelSearch} onChange={setModelSearch} placeholder="Search models" />
            </div>
          )}
          <div className="option-grid">
            {models.map((m) => (
              <OptionButton
                key={m.id}
                selected={modelId === m.id}
                title={m.name}
                sub={`${m.year} - ${m.tier} tier`}
                onClick={() => { setModelId(m.id); setStep(3) }}
              />
            ))}
            {models.length === 0 && (
              <p className="muted small">No model matches that search.</p>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- step 3 problem */}
      {step === 3 && (
        <div className="card card--pad-lg">
          <div className="row-between mb-2">
            <h3>What is the problem?</h3>
            <Badge tone="copper">{catalog.models.find((m) => m.id === modelId)?.name}</Badge>
          </div>
          <div className="option-grid">
            {catalog.problems.map((p) => (
              <OptionButton
                key={p.id}
                selected={problemId === p.id}
                title={p.name}
                sub={p.description}
                icon={categoryIcon(p.category)}
                onClick={() => { setProblemId(p.id); setStep(4) }}
              />
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- step 4 details */}
      {step === 4 && (
        <div className="card card--pad-lg stack">
          <h3>Anything else worth knowing?</h3>
          <p className="muted small" style={{ marginTop: -8 }}>
            Optional, but a photo and a sentence usually mean a sharper quotation.
          </p>

          <div className="field">
            <label className="label">Describe what happened</label>
            <textarea
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="For example: dropped it on tiles last night, screen works but the bottom third is black."
              maxLength={1000}
            />
            <span className="hint">{notes.length}/1000</span>
          </div>

          <div className="field">
            <label className="label">Photo or short video (up to 4)</label>
            <input type="file" accept="image/*,video/mp4" className="input" onChange={onPickFile} />
            {photos.length > 0 && (
              <div className="row-wrap mt-1">
                {photos.map((src, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img
                      src={src}
                      alt={`Attachment ${i + 1}`}
                      style={{ width: 78, height: 78, objectFit: 'cover', borderRadius: 'var(--r)', border: '1px solid var(--line)' }}
                    />
                    <button
                      className="icon-btn"
                      style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24 }}
                      onClick={() => setPhotos((list) => list.filter((_, j) => j !== i))}
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button size="lg" variant="copper" loading={loading} onClick={runEstimate}>
            Show my estimate <IconArrowRight size={16} />
          </Button>
        </div>
      )}

      {/* --------------------------------------------------- step 5 estimate */}
      {step === 5 && result && (
        <div className="stack">
          <div className="estimate-band">
            <div className="label">Estimated repair cost</div>
            <div className="amount">{lkrRange(result.estimate.totalLow, result.estimate.totalHigh)}</div>
            <div className="sub">
              {result.estimate.modelName} - {result.estimate.problemName.toLowerCase()}
            </div>

            <div className="estimate-rows">
              {result.estimate.needsPart && (
                <div className="estimate-row">
                  <span>Spare part</span>
                  <b>{lkrRange(result.estimate.partLow, result.estimate.partHigh)}</b>
                </div>
              )}
              <div className="estimate-row">
                <span>Labour / service charge</span>
                <b>{lkr(result.estimate.labour)}</b>
              </div>
              <div className="estimate-row">
                <span>Typical repair time</span>
                <b>{result.estimate.timeLabel}</b>
              </div>
              <div className="estimate-row">
                <span>Confidence</span>
                <b>{result.estimate.confidence}</b>
              </div>
            </div>
          </div>

          <div className="note note--amber">{result.estimate.disclaimer}</div>

          <div className="btn-row">
            <Button size="lg" variant="copper" onClick={startRequest}>
              Send this to nearby technicians
            </Button>
            <Button size="lg" variant="outline" onClick={() => { setStep(1); setResult(null) }}>
              Start over
            </Button>
          </div>

          {/* suggested technicians */}
          <div className="mt-2">
            <div className="section-title">
              <h3>Technicians who handle this</h3>
              <Link to={`/technicians?category=${result.estimate.category}`} className="small">See all</Link>
            </div>
            <div className="stack-sm">
              {result.technicians.map((t) => (
                <Link key={t.id} to={`/technicians/${t.id}`} className="card card--link card--tight row">
                  <Avatar initials={t.initials} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <b className="truncate">{t.shopName}</b>
                      {t.verified && <IconShield size={13} style={{ color: 'var(--teal)' }} />}
                    </div>
                    <div className="tiny muted">{t.area} - {km(t.distanceKm)}</div>
                  </div>
                  <div className="right">
                    <RatingLine value={t.rating} count={t.reviewCount} />
                    <div className="tiny muted">{lkrRange(t.serviceChargeLow, t.serviceChargeHigh)}</div>
                  </div>
                </Link>
              ))}
              {result.technicians.length === 0 && (
                <EmptyState
                  icon={<IconPhone className="ic" />}
                  title="No technician nearby covers this fault yet"
                  body="Try widening your area, or send a repair request and wait for a response."
                />
              )}
            </div>
          </div>

          {/* suggested parts */}
          {result.parts.length > 0 && (
            <div className="mt-2">
              <div className="section-title">
                <h3>Parts this repair may need</h3>
                <Link to={`/parts?modelId=${result.estimate.modelId}`} className="small">See all</Link>
              </div>
              <div className="stack-sm">
                {result.parts.map((p) => (
                  <Link key={p.id} to={`/parts/${p.id}`} className="card card--link card--tight row-between">
                    <div style={{ minWidth: 0 }}>
                      <b className="truncate" style={{ display: 'block' }}>{p.name}</b>
                      <div className="row-wrap mt-1">
                        <Badge tone="copper">{QUALITY_LABEL[p.quality]}</Badge>
                        <Badge tone={p.inStock ? 'teal' : 'red'}>
                          {p.inStock ? `${p.stock} in stock` : 'Out of stock'}
                        </Badge>
                      </div>
                    </div>
                    <b className="price price--sm nowrap">{lkr(p.price)}</b>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* navigation */}
      {step > 1 && step < 5 && (
        <div className="row-between mt-2">
          <Button variant="ghost" onClick={() => setStep((s) => (s - 1) as Step)}>
            <IconArrowLeft size={16} /> Back
          </Button>
          {step < 4 && (
            <Button
              variant="outline"
              disabled={!canContinue}
              onClick={() => setStep((s) => (s + 1) as Step)}
            >
              Continue <IconArrowRight size={16} />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
