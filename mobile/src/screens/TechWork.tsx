import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { useApp } from '../store'
import { get } from '../lib/api'
import { Card, Empty, ErrorBox, Loading, Page, Pill, Row, T, useLive } from '../ui'
import { ago, lkr } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function Leads() {
  const { push, unread, colors, live, user } = useApp()
  const leads = useLive(() => get<{ items: any[] }>('/api/technician/leads'), [])
  const summary = useLive(() => get<any>('/api/technician/summary'), [])
  const s = summary.data?.stats

  const bell = (
    <Pressable onPress={() => push('notifications')} hitSlop={10}>
      <Text style={{ fontSize: 22 }}>🔔</Text>
      {unread > 0 ? <View style={{ position: 'absolute', top: -4, right: -6, backgroundColor: colors.red, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{unread}</Text></View> : null}
    </Pressable>
  )

  return (
    <Page title={`Hi ${(user?.name || '').split(' ')[0]}`} right={bell} onRefresh={() => { leads.reload(); summary.reload() }}>
      {s ? (
        <Row gap={10}>
          {[['Open leads', s.openLeads], ['Quotes sent', s.quotesSent], ['Active jobs', s.activeJobs]].map(([l, v]) => (
            <View key={String(l)} style={{ flex: 1 }}><Card style={{ alignItems: 'center' }}><T size={22} weight="800" color="copper">{v}</T><T size={11} color="muted">{l}</T></Card></View>
          ))}
        </Row>
      ) : null}
      <Row><T size={17} weight="700" style={{ flex: 1 }}>Repair requests near you</T><T size={12} color={live ? 'teal' : 'soft'}>{live ? '● live' : '○ offline'}</T></Row>
      {leads.loading ? <Loading /> : leads.error ? <ErrorBox text={leads.error} onRetry={leads.reload} /> : !leads.data?.items.length ? <Empty text="No open requests right now. New ones appear here the moment a customer sends them." /> : leads.data.items.map((r) => (
        <Card key={r.id} onPress={() => push('request', { id: r.id })}>
          <Row><T weight="700" style={{ flex: 1 }}>{r.modelName}</T><Pill status={r.status} /></Row>
          <T size={13} color="muted">{r.problemName} - {r.area}{r.distanceKm != null ? ` - ${r.distanceKm} km` : ''}</T>
          <T size={12} color="soft">Est. {lkr(r.estimateLow)} - {lkr(r.estimateHigh)} - {ago(r.createdAt)}</T>
          {r.alreadyQuoted ? <T size={12} color="teal" weight="600">You have quoted</T> : r.matchesCategory ? <T size={12} color="copper" weight="600">Matches your skills</T> : null}
        </Card>
      ))}
    </Page>
  )
}

export function Jobs() {
  const { push } = useApp()
  const { data, loading, error, reload } = useLive(() => get<any>('/api/technician/summary'), [])
  return (
    <Page title="My jobs" onRefresh={reload}>
      {loading ? <Loading /> : error ? <ErrorBox text={error} onRetry={reload} /> : (<>
        {data.stats ? <Card><T size={13} color="muted">Win rate {data.stats.winRate}% - {data.stats.completedJobs} completed - rating {Number(data.stats.rating).toFixed(1)}</T></Card> : null}
        <T weight="700" size={16}>Jobs</T>
        {!data.jobs.length ? <Empty text="No jobs yet. Win a quotation and it appears here." /> : data.jobs.map((r: any) => (
          <Card key={r.id} onPress={() => push('request', { id: r.id })}>
            <Row><T weight="700" style={{ flex: 1 }}>{r.modelName}</T><Pill status={r.status} /></Row>
            <T size={13} color="muted">{r.problemName} - {r.customerName}</T>
          </Card>
        ))}
        <T weight="700" size={16}>My quotations</T>
        {!data.quotations.length ? <Empty text="You have not quoted yet." /> : data.quotations.map((q: any) => (
          <Card key={q.id} onPress={() => push('request', { id: q.requestId })}>
            <Row><T weight="700" style={{ flex: 1 }}>{q.request?.modelName || 'Request'}</T><Pill status={q.status} /></Row>
            <T size={13} color="copper" weight="600">{lkr(q.priceLow)} - {lkr(q.priceHigh)}</T>
          </Card>
        ))}
      </>)}
    </Page>
  )
}
