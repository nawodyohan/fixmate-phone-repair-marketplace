import React, { useState } from 'react'
import { useApp } from '../store'
import { post } from '../lib/api'
import { Btn, Card, Chip, Field, Hscroll, Page, Row, Stars, T } from '../ui'
import { lkr } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function Diagnose() {
  const { catalog, pop, push, toast, user } = useApp()
  const [brandId, setBrandId] = useState('')
  const [modelId, setModelId] = useState('')
  const [problemId, setProblemId] = useState('')
  const [result, setResult] = useState<any>(null)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  if (!catalog) return <Page title="Diagnose" onBack={pop}><T color="muted">Loading...</T></Page>
  const models = catalog.models.filter((m: any) => m.brandId === brandId)

  async function estimate(pid: string) {
    setProblemId(pid); setBusy(true)
    try { setResult(await post('/api/estimate', { problemId: pid, modelId, area: user?.area })) }
    catch (e: any) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  async function send() {
    setBusy(true)
    try {
      const r = await post<{ request: any }>('/api/requests', { brandId, modelId, problemId, notes, area: user?.area })
      toast('Request sent. Nearby technicians were notified.', 'ok')
      pop(); push('request', { id: r.request.id })
    } catch (e: any) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  const est = result?.estimate
  return (
    <Page title="Diagnose my phone" onBack={pop}>
      <T weight="700" size={16}>1. Brand</T>
      <Hscroll>{catalog.brands.map((b: any) => (
        <Chip key={b.id} label={b.name} active={brandId === b.id} onPress={() => { setBrandId(b.id); setModelId(''); setProblemId(''); setResult(null) }} />
      ))}</Hscroll>

      {brandId ? (<>
        <T weight="700" size={16}>2. Model</T>
        <Row wrap>{models.map((m: any) => (
          <Chip key={m.id} label={m.name} active={modelId === m.id} onPress={() => { setModelId(m.id); setProblemId(''); setResult(null) }} />
        ))}</Row>
      </>) : null}

      {modelId ? (<>
        <T weight="700" size={16}>3. What is wrong?</T>
        {catalog.problems.map((p: any) => (
          <Card key={p.id} onPress={() => estimate(p.id)} style={problemId === p.id ? { borderColor: '#c1743c', borderWidth: 1.5 } : undefined}>
            <T weight="600">{p.name}</T>
            <T size={13} color="muted">{p.description}</T>
          </Card>
        ))}
      </>) : null}

      {est ? (<>
        <Card>
          <T color="muted" size={13}>Estimated cost</T>
          <T size={26} weight="800" color="copper">{lkr(est.totalLow)} - {lkr(est.totalHigh)}</T>
          <T size={13} color="muted">Parts {lkr(est.partLow)} to {lkr(est.partHigh)} - Labour {lkr(est.labour)}</T>
          <T size={13} color="muted">{est.timeLabel} - {est.confidence}</T>
          <T size={12} color="soft">{est.disclaimer}</T>
        </Card>
        {result.technicians?.length ? (<>
          <T weight="700" size={16}>Nearby technicians for this fault</T>
          {result.technicians.map((t: any) => (
            <Card key={t.id} onPress={() => push('technician', { id: t.id })}>
              <T weight="700">{t.shopName}{t.verified ? '  ✓' : ''}</T>
              <Row><Stars value={t.rating} /><T size={12} color="muted">{Number(t.rating).toFixed(1)} - {t.distanceKm != null ? `${t.distanceKm} km` : t.area}</T></Row>
            </Card>
          ))}
        </>) : null}
        <Field label="Anything the technician should know? (optional)" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 70 }} />
        <Btn label="Send repair request" onPress={send} busy={busy} />
      </>) : null}
    </Page>
  )
}
