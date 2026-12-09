import React, { useState } from 'react'
import { Alert } from 'react-native'
import { useApp } from '../store'
import { get, patch, post } from '../lib/api'
import { Btn, Card, Chip, Empty, ErrorBox, Field, Hscroll, Loading, Page, Pill, Row, Stars, T, useLive } from '../ui'
import { ago, lkr } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function Requests() {
  const { push } = useApp()
  const [status, setStatus] = useState('')
  const { data, loading, error, reload } = useLive(() => get<{ items: any[] }>('/api/requests', { status }), [status])
  return (
    <Page title="My repairs" onRefresh={reload}>
      <Hscroll>
        {[['', 'All'], ['open', 'Open'], ['quoted', 'Quoted'], ['in_progress', 'In progress'], ['completed', 'Completed']].map(([v, l]) => (
          <Chip key={v} label={l} active={status === v} onPress={() => setStatus(v)} />
        ))}
      </Hscroll>
      {loading ? <Loading /> : error ? <ErrorBox text={error} onRetry={reload} /> : !data?.items.length ? <Empty text="Nothing here yet." /> : data.items.map((r) => (
        <Card key={r.id} onPress={() => push('request', { id: r.id })}>
          <Row><T weight="700" style={{ flex: 1 }}>{r.modelName}</T><Pill status={r.status} /></Row>
          <T size={13} color="muted">{r.problemName} - {r.area}</T>
          <T size={12} color="soft">{r.quotationCount} quotation{r.quotationCount === 1 ? '' : 's'} - {ago(r.createdAt)}{r.technicianName ? ` - ${r.technicianName}` : ''}</T>
        </Card>
      ))}
    </Page>
  )
}

export function RequestDetail({ id }: { id: string }) {
  const { pop, push, user, toast } = useApp()
  const { data, loading, error, reload } = useLive(() => get<any>(`/api/requests/${id}`), [id])
  const [busy, setBusy] = useState('')
  const [priceLow, setPriceLow] = useState('')
  const [priceHigh, setPriceHigh] = useState('')
  const [timeEstimate, setTimeEstimate] = useState('')
  const [note, setNote] = useState('')
  const [rating, setRating] = useState(5)
  const [review, setReview] = useState('')

  if (loading) return <Page title="Repair" onBack={pop}><Loading /></Page>
  if (error || !data) return <Page title="Repair" onBack={pop}><ErrorBox text={error || 'Not found'} onRetry={reload} /></Page>

  const r = data.request
  const isCustomer = user?.role === 'customer' && r.customerId === user.id
  const isTech = user?.role === 'technician'
  const myQuote = data.quotations.find((q: any) => q.technicianId === user?.technicianId)
  const assignedToMe = isTech && r.assignedTechnicianId === user?.technicianId

  async function run(label: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(label)
    try { await fn(); toast(ok, 'ok'); reload() } catch (e: any) { toast(e.message, 'err') } finally { setBusy('') }
  }
  const respond = (qid: string, action: 'accept' | 'decline') => run(`${action}${qid}`, () => patch(`/api/quotations/${qid}`, { action }), action === 'accept' ? 'Technician selected' : 'Quotation declined')
  const setStatus = (status: string, ok: string) => run(status, () => patch(`/api/requests/${id}`, { status }), ok)
  const confirmCancel = () => Alert.alert('Cancel this request?', 'Technicians will be told.', [
    { text: 'Keep it', style: 'cancel' }, { text: 'Cancel request', style: 'destructive', onPress: () => setStatus('cancelled', 'Request cancelled') }])

  return (
    <Page title={r.modelName} onBack={pop} onRefresh={reload}>
      <Card>
        <Row><T weight="700" style={{ flex: 1 }}>{r.problemName}</T><Pill status={r.status} /></Row>
        <T size={13} color="muted">{r.customerName} - {r.area}</T>
        {r.notes ? <T size={14}>{r.notes}</T> : null}
        <T size={13} color="muted">Estimate {lkr(r.estimateLow)} - {lkr(r.estimateHigh)}{r.budgetHigh ? ` - Budget up to ${lkr(r.budgetHigh)}` : ''}</T>
        {r.technicianName ? <T size={13} color="teal" weight="600">Technician: {r.technicianName}</T> : null}
        <T size={12} color="soft">Sent {ago(r.createdAt)}</T>
      </Card>

      {/* ---- customer: compare quotations ---- */}
      {isCustomer || user?.role === 'admin' ? (<>
        <T weight="700" size={16}>Quotations ({data.quotations.length})</T>
        {!data.quotations.length ? <Empty text="Waiting for technicians to quote. You will get a notification the moment one arrives." /> : data.quotations.map((q: any) => (
          <Card key={q.id}>
            <Row><T weight="700" style={{ flex: 1 }}>{q.technicianName}{q.technicianVerified ? '  ✓' : ''}</T><Pill status={q.status} /></Row>
            <T weight="800" size={18} color="copper">{lkr(q.priceLow)} - {lkr(q.priceHigh)}</T>
            <Row><Stars value={q.technicianRating} /><T size={12} color="muted">{q.distanceKm != null ? `${q.distanceKm} km - ` : ''}{q.timeEstimate}</T></Row>
            {q.partsNeeded ? <T size={13} color="muted">Parts: {q.partsNeeded}</T> : null}
            {q.note ? <T size={13}>{q.note}</T> : null}
            {isCustomer && q.status === 'pending' && ['open', 'quoted'].includes(r.status) ? (
              <Row>
                <Btn small label="Accept" kind="teal" busy={busy === `accept${q.id}`} onPress={() => respond(q.id, 'accept')} />
                <Btn small label="Decline" kind="ghost" busy={busy === `decline${q.id}`} onPress={() => respond(q.id, 'decline')} />
                <Btn small label="Chat" kind="ghost" onPress={() => push('chat', { requestId: r.id, technicianId: q.technicianId, title: q.technicianName })} />
              </Row>
            ) : null}
          </Card>
        ))}
      </>) : null}

      {isCustomer && ['open', 'quoted'].includes(r.status) ? <Btn label="Cancel request" kind="ghost" onPress={confirmCancel} /> : null}
      {isCustomer && r.status === 'in_progress' ? <Btn label="Mark repair as complete" kind="teal" busy={busy === 'completed'} onPress={() => setStatus('completed', 'Marked complete')} /> : null}
      {isCustomer && r.assignedTechnicianId ? <Btn label={`Message ${r.technicianName || 'technician'}`} kind="ghost" onPress={() => push('chat', { requestId: r.id, technicianId: r.assignedTechnicianId, title: r.technicianName })} /> : null}

      {isCustomer && r.status === 'completed' && r.assignedTechnicianId ? (
        <Card>
          <T weight="700">Rate {r.technicianName}</T>
          <Row>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n}★`} active={rating === n} onPress={() => setRating(n)} />)}</Row>
          <Field placeholder="How did it go?" value={review} onChangeText={setReview} multiline style={{ minHeight: 70 }} />
          <Btn label="Post review" busy={busy === 'review'} disabled={review.trim().length < 5}
            onPress={() => run('review', () => post(`/api/technicians/${r.assignedTechnicianId}/reviews`, { rating, text: review, requestId: r.id }), 'Thanks for your review')} />
        </Card>
      ) : null}

      {/* ---- technician: quote, start, finish ---- */}
      {isTech && !myQuote && ['open', 'quoted'].includes(r.status) ? (
        <Card>
          <T weight="700">Send your quotation</T>
          <Row>
            <Field label="Lowest (LKR)" value={priceLow} onChangeText={setPriceLow} keyboardType="numeric" style={{ minWidth: 120 }} />
            <Field label="Highest (LKR)" value={priceHigh} onChangeText={setPriceHigh} keyboardType="numeric" style={{ minWidth: 120 }} />
          </Row>
          <Field label="Time needed" placeholder="e.g. 2 hours" value={timeEstimate} onChangeText={setTimeEstimate} />
          <Field label="Note to customer" value={note} onChangeText={setNote} multiline style={{ minHeight: 60 }} />
          <Btn label="Send quotation" busy={busy === 'quote'}
            onPress={() => run('quote', () => post(`/api/requests/${id}/quotations`, { priceLow, priceHigh, timeEstimate, note }), 'Quotation sent')} />
        </Card>
      ) : null}
      {isTech && myQuote ? <Card><T weight="700">Your quotation</T><T color="copper" weight="700">{lkr(myQuote.priceLow)} - {lkr(myQuote.priceHigh)}</T><Pill status={myQuote.status} /></Card> : null}
      {assignedToMe && r.status === 'in_progress' ? <Btn label="Mark job complete" kind="teal" busy={busy === 'completed'} onPress={() => setStatus('completed', 'Job marked complete')} /> : null}
      {isTech && (assignedToMe || myQuote) ? <Btn label={`Message ${r.customerName}`} kind="ghost" onPress={() => push('chat', { requestId: r.id, technicianId: user?.technicianId, customerId: r.customerId, title: r.customerName })} /> : null}
    </Page>
  )
}
