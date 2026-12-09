import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { useApp } from '../store'
import { get } from '../lib/api'
import { Btn, Card, Empty, Loading, Page, Pill, Row, T, useLive } from '../ui'
import { ago, lkr } from '../theme'

export default function Home() {
  const { user, colors, go, push, unread, live } = useApp()
  const { data, loading, reload } = useLive(() => get<{ items: any[] }>('/api/requests'), []) // eslint-disable-line @typescript-eslint/no-explicit-any

  const bell = (
    <Pressable onPress={() => push('notifications')} hitSlop={10}>
      <Text style={{ fontSize: 22 }}>🔔</Text>
      {unread > 0 ? (
        <View style={{ position: 'absolute', top: -4, right: -6, backgroundColor: colors.red, borderRadius: 9, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{unread}</Text>
        </View>
      ) : null}
    </Pressable>
  )

  return (
    <Page title={`Hi ${(user?.name || '').split(' ')[0]}`} right={bell} onRefresh={reload}>
      <Card style={{ backgroundColor: colors.copperSoft }}>
        <T size={18} weight="700">What is wrong with your phone?</T>
        <T color="muted" size={14}>Get an instant estimate, then compare quotes from nearby technicians.</T>
        <View style={{ height: 6 }} />
        <Btn label="Diagnose my phone" onPress={() => push('diagnose')} />
      </Card>

      <Row gap={10}>
        {[['Technicians', 'technicians', '🛠'], ['Spare parts', 'parts', '🔩'], ['My requests', 'requests', '📋']].map(([label, tab, icon]) => (
          <Pressable key={tab} onPress={() => go(tab)} style={{ flex: 1 }}>
            <Card style={{ alignItems: 'center', paddingVertical: 16 }}>
              <Text style={{ fontSize: 24 }}>{icon}</Text>
              <T size={13} weight="600">{label}</T>
            </Card>
          </Pressable>
        ))}
      </Row>

      <Row><T size={17} weight="700" style={{ flex: 1 }}>Your repairs</T><T size={12} color={live ? 'teal' : 'soft'}>{live ? '● live' : '○ offline'}</T></Row>
      {loading ? <Loading /> : !data?.items.length ? <Empty text="No repair requests yet. Tap Diagnose my phone to start." /> : (
        data.items.slice(0, 4).map((r) => (
          <Card key={r.id} onPress={() => push('request', { id: r.id })}>
            <Row><T weight="700" style={{ flex: 1 }}>{r.modelName}</T><Pill status={r.status} /></Row>
            <T color="muted" size={13}>{r.problemName}</T>
            <T color="soft" size={12}>{r.quotationCount} quotation{r.quotationCount === 1 ? '' : 's'} - est. {lkr(r.estimateLow)} to {lkr(r.estimateHigh)} - {ago(r.createdAt)}</T>
          </Card>
        ))
      )}
    </Page>
  )
}
