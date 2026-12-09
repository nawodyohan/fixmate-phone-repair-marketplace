/**
 * Module 6.7 - create a repair request.
 * The request carries everything a technician needs to quote without a phone
 * call: brand, model, fault, photos, location, preferred time and budget.
 */

import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { post } from '../../lib/api'
import { Button, Field, Loading } from '../../components/ui'
import { IconArrowRight, IconCheck } from '../../components/ui/Icons'
import { lkrRange } from '../../utils/format'
import type { Estimate, RepairRequest } from '../../types'

export default function NewRequest() {
  const { catalog, area, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [brandId, setBrandId] = useState(params.get('brandId') || '')
  const [modelId, setModelId] = useState(params.get('modelId') || '')
  const [problemId, setProblemId] = useState(params.get('problemId') || '')
  const [notes, setNotes] = useState(params.get('notes') || '')
  const [preferredTime, setPreferredTime] = useState('As soon as possible')
  const [budgetLow, setBudgetLow] = useState('')
  const [budgetHigh, setBudgetHigh] = useState('')
  const [areaName, setAreaName] = useState(area.name)
  const [photos, setPhotos] = useState<string[]>([])
  const [estimate, setEstimate] = useState<Estimate | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const models = useMemo(
    () => (catalog?.models || []).filter((m) => !brandId || m.brandId === brandId),
    [catalog, brandId],
  )

  /* Keep the live estimate in step with the chosen model and fault. */
  useEffect(() => {
    if (!modelId || !problemId) {
      setEstimate(null)
      return
    }
    let alive = true
    post<{ estimate: Estimate }>('/api/estimate', { problemId, modelId })
      .then((res) => { if (alive) setEstimate(res.estimate) })
      .catch(() => { /* the estimate is a convenience, not a blocker */ })
    return () => { alive = false }
  }, [modelId, problemId])

  if (!catalog) return <div className="page"><Loading /></div>

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      toast('Please choose a file under 4 MB', 'err')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setPhotos((list) => [...list, String(reader.result)].slice(0, 4))
    reader.readAsDataURL(file)
  }

  async function submit() {
    const next: Record<string, string> = {}
    if (!modelId) next.modelId = 'Choose your phone model'
    if (!problemId) next.problemId = 'Choose what is wrong'
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      // Photos are uploaded first so the request stores URLs, not base64.
      const urls: string[] = []
      for (const dataUrl of photos) {
        try {
          const res = await post<{ url: string }>('/api/uploads', { data: dataUrl })
          urls.push(res.url)
        } catch {
          // An upload failure should not lose the whole request.
        }
      }

      const res = await post<{ request: RepairRequest }>('/api/requests', {
        brandId: brandId || models.find((m) => m.id === modelId)?.brandId,
        modelId, problemId, notes, photos: urls,
        area: areaName, preferredTime,
        budgetLow: budgetLow ? Number(budgetLow) : null,
        budgetHigh: budgetHigh ? Number(budgetHigh) : null,
      })
      toast('Request sent to nearby technicians', 'ok')
      navigate(`/requests/${res.request.id}`)
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page page--narrow">
      <div className="page-head">
        <div className="eyebrow">New repair request</div>
        <h1>Tell technicians what you need</h1>
        <p className="lede">
          Nearby technicians who cover this fault will see your request and send back
          a price, a repair time and the parts they would use. You choose.
        </p>
      </div>

      <div className="stack">
        <div className="card card--pad-lg stack">
          <h3>Your phone</h3>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <Field label="Brand">
              <select
                className="select"
                value={brandId}
                onChange={(e) => { setBrandId(e.target.value); setModelId('') }}
              >
                <option value="">Any brand</option>
                {catalog.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>

            <Field label="Model" required error={errors.modelId}>
              <select className="select" value={modelId} onChange={(e) => setModelId(e.target.value)}>
                <option value="">Choose a model</option>
                {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
          </div>

          <Field label="What is the problem?" required error={errors.problemId}>
            <select className="select" value={problemId} onChange={(e) => setProblemId(e.target.value)}>
              <option value="">Choose a fault</option>
              {catalog.problems.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>

          <Field
            label="Describe what happened"
            hint="A sentence or two. What happened, when, and what you have already tried."
          >
            <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
          </Field>

          <Field label="Photos or a short video" hint="Optional - up to 4 files, under 4 MB each.">
            <input type="file" accept="image/*,video/mp4" className="input" onChange={onPickFile} />
            {photos.length > 0 && (
              <div className="row-wrap mt-1">
                {photos.map((src, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img
                      src={src}
                      alt={`Attachment ${i + 1}`}
                      style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 'var(--r)', border: '1px solid var(--line)' }}
                    />
                    <button
                      className="icon-btn"
                      style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24 }}
                      onClick={() => setPhotos((list) => list.filter((_, j) => j !== i))}
                      aria-label="Remove attachment"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Field>
        </div>

        {estimate && (
          <div className="estimate-band">
            <div className="label">FixMate estimate for this repair</div>
            <div className="amount">{lkrRange(estimate.totalLow, estimate.totalHigh)}</div>
            <div className="sub">
              {estimate.timeLabel} - {estimate.confidence.toLowerCase()}. Technicians will quote against this.
            </div>
          </div>
        )}

        <div className="card card--pad-lg stack">
          <h3>Where and when</h3>

          <Field label="Your area">
            <select className="select" value={areaName} onChange={(e) => setAreaName(e.target.value)}>
              {catalog.areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
            </select>
          </Field>

          <Field label="Preferred repair time">
            <select className="select" value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)}>
              {[
                'As soon as possible', 'Today', 'Weekday morning', 'Weekday afternoon',
                'Weekday evening', 'Saturday morning', 'Weekend', 'Any time',
              ].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>

          <Field label="Your budget" hint="Optional. Technicians use this to suggest the right part quality.">
            <div className="input-group">
              <input
                className="input" type="number" min={0} placeholder="From (LKR)"
                value={budgetLow} onChange={(e) => setBudgetLow(e.target.value)}
              />
              <span className="muted">to</span>
              <input
                className="input" type="number" min={0} placeholder="To (LKR)"
                value={budgetHigh} onChange={(e) => setBudgetHigh(e.target.value)}
              />
            </div>
          </Field>
        </div>

        <div className="note note--teal">
          <b>What happens next.</b> Technicians within 15 km who handle this fault are
          notified immediately. Most send a quotation within a couple of hours. You can
          compare the quotes, chat with each technician, and accept only the one you trust.
        </div>

        <div className="btn-row">
          <Button size="lg" variant="copper" loading={saving} onClick={submit}>
            Send request <IconArrowRight size={16} />
          </Button>
          <Button size="lg" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
        </div>

        <ul className="small muted" style={{ paddingLeft: 18 }}>
          <li><IconCheck size={13} /> Sending a request is free and does not commit you to anything.</li>
          <li><IconCheck size={13} /> Your phone number is shared only with technicians you reply to.</li>
        </ul>
      </div>
    </div>
  )
}
