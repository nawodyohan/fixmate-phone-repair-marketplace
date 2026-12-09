import React, { useEffect, useState } from 'react'
import { Linking, View } from 'react-native'
import { useApp } from '../store'
import { get, post } from '../lib/api'
import { Btn, Card, Chip, Empty, ErrorBox, Field, Hscroll, Loading, Page, Row, Stars, T, useLive } from '../ui'
import { lkr } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function Technicians() {
  const { catalog, push, user } = useApp()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [category, setCategory] = useState('')
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 300); return () => clearTimeout(t) }, [q])
  const { data, loading, error, reload } = useLive(
    () => get<{ items: any[] }>('/api/technicians', { q: debounced, category, area: user?.area, perPage: 40 }), [debounced, category])

  return (
    <Page title="Technicians" onRefresh={reload}>
      <Field placeholder="Search shops, areas..." value={q} onChangeText={setQ} />
      <Hscroll>
        <Chip label="All" active={!category} onPress={() => setCategory('')} />
        {(catalog?.repairCategories || []).map((c: any) => <Chip key={c.id} label={c.label} active={category === c.id} onPress={() => setCategory(c.id)} />)}
      </Hscroll>
      {loading ? <Loading /> : error ? <ErrorBox text={error} onRetry={reload} /> : !data?.items.length ? <Empty text="No technicians match." /> : data.items.map((t) => (
        <Card key={t.id} onPress={() => push('technician', { id: t.id })}>
          <Row><T weight="700" style={{ flex: 1 }}>{t.shopName}{t.verified ? '  ✓' : ''}</T>{!t.available ? <T size={12} color="red">Busy</T> : null}</Row>
          <Row><Stars value={t.rating} /><T size={12} color="muted">{Number(t.rating).toFixed(1)} ({t.reviewCount}) - {t.distanceKm != null ? `${t.distanceKm} km` : t.area}</T></Row>
          <T size={13} color="muted">From {lkr(t.serviceChargeLow)} - {t.area}</T>
        </Card>
      ))}
    </Page>
  )
}

export function TechnicianDetail({ id }: { id: string }) {
  const { pop, push, user, isSaved, toggleSaved, toast, colors } = useApp()
  const { data, loading, error, reload } = useLive(() => get<any>(`/api/technicians/${id}`, { area: user?.area }), [id])
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <Page title="Technician" onBack={pop}><Loading /></Page>
  if (error || !data) return <Page title="Technician" onBack={pop}><ErrorBox text={error || 'Not found'} onRetry={reload} /></Page>
  const t = data.technician

  async function review() {
    setBusy(true)
    try { await post(`/api/technicians/${id}/reviews`, { rating, text }); setText(''); toast('Thanks for your review', 'ok'); reload() }
    catch (e: any) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  return (
    <Page title={t.shopName} onBack={pop}>
      <Card>
        <Row><Stars value={t.rating} /><T size={13} color="muted">{Number(t.rating).toFixed(1)} from {t.reviewCount} reviews{t.verified ? ' - Verified' : ''}</T></Row>
        <T size={13} color="muted">{t.area} - {t.distanceKm != null ? `${t.distanceKm} km away - ` : ''}{t.workingHours}</T>
        <T size={13} color="muted">{t.completedRepairs} repairs - {t.yearsExperience} years - from {lkr(t.serviceChargeLow)}</T>
        {t.about ? <T size={14}>{t.about}</T> : null}
      </Card>
      <Row gap={8}>
        <View style={{ flex: 1 }}><Btn label="Call" kind="teal" small onPress={() => Linking.openURL(`tel:${String(t.phone).replace(/\s/g, '')}`)} /></View>
        <View style={{ flex: 1 }}><Btn label="WhatsApp" kind="ghost" small onPress={() => Linking.openURL(`https://wa.me/${String(t.whatsapp || t.phone).replace(/\D/g, '')}`)} /></View>
        <View style={{ flex: 1 }}><Btn label={isSaved('technician', id) ? 'Saved ✓' : 'Save'} kind="ghost" small onPress={() => toggleSaved('technician', id)} /></View>
      </Row>
      {user?.role === 'customer' ? <Btn label="Send a message" onPress={() => push('chat', { technicianId: id, title: t.shopName })} /> : null}

      {t.services?.length ? (<>
        <T weight="700" size={16}>Services</T>
        {t.services.map((s: any) => (
          <Card key={s.id}><Row><T weight="600" style={{ flex: 1 }}>{s.name}</T><T size={13} color="copper">{lkr(s.low)} - {lkr(s.high)}</T></Row><T size={12} color="soft">{s.time}</T></Card>
        ))}
      </>) : null}

      <T weight="700" size={16}>Reviews</T>
      {!data.reviews.length ? <Empty text="No reviews yet." /> : data.reviews.map((r: any) => (
        <Card key={r.id}>
          <Row><T weight="600" style={{ flex: 1 }}>{r.authorName}</T><Stars value={r.rating} /></Row>
          <T size={14}>{r.text}</T>
          <T size={12} color="soft">{r.date}{r.verified ? ' - Verified repair' : ''}</T>
        </Card>
      ))}

      {user?.role === 'customer' ? (
        <Card>
          <T weight="700">Write a review</T>
          <Row>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={`${n}★`} active={rating === n} onPress={() => setRating(n)} />)}</Row>
          <Field placeholder="How was the repair?" value={text} onChangeText={setText} multiline style={{ minHeight: 70, borderColor: colors.line }} />
          <Btn label="Post review" onPress={review} busy={busy} disabled={text.trim().length < 5} />
        </Card>
      ) : null}
    </Page>
  )
}
