import React, { useEffect, useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { useApp } from '../store'
import { get, post } from '../lib/api'
import { Card, Empty, ErrorBox, Loading, Page, Row, T, TOP, useLive } from '../ui'
import { ago } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function Messages() {
  const { push, colors } = useApp()
  const { data, loading, error, reload } = useLive(() => get<{ items: any[] }>('/api/messages/threads'), [])
  return (
    <Page title="Messages" onRefresh={reload}>
      {loading ? <Loading /> : error ? <ErrorBox text={error} onRetry={reload} /> : !data?.items.length ? <Empty text="No conversations yet. Message a technician from their profile or a quotation." /> : data.items.map((t) => (
        <Card key={t.threadId} onPress={() => push('chat', { threadId: t.threadId, title: t.title })}>
          <Row>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.teal, fontWeight: '700' }}>{t.initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Row><T weight="700" style={{ flex: 1 }} lines={1}>{t.title}</T><T size={11} color="soft">{ago(t.lastAt)}</T></Row>
              <T size={12} color="soft" lines={1}>{t.subtitle}</T>
              <T size={13} color="muted" lines={1}>{t.lastMessage}</T>
            </View>
            {t.unread > 0 ? <View style={{ backgroundColor: colors.copper, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.onAccent, fontSize: 11, fontWeight: '700' }}>{t.unread}</Text></View> : null}
          </Row>
        </Card>
      ))}
    </Page>
  )
}

/** params: { threadId } to open an existing thread, or { requestId?, technicianId, customerId? } to start one. */
export function Chat({ threadId, requestId, technicianId, customerId, title }: {
  threadId?: string; requestId?: string; technicianId?: string; customerId?: string; title?: string
}) {
  const { pop, user, toast, colors } = useApp()
  const tid = threadId || (requestId ? `${requestId}:${technicianId}` : `direct-${user?.role === 'technician' ? customerId : user?.id}:${technicianId}`)
  const { data, loading } = useLive(() => get<{ items: any[] }>(`/api/messages/${encodeURIComponent(tid)}`), [tid])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const scroller = useRef<ScrollView>(null)
  const items = data?.items || []
  const first = items[0]
  const reqId = requestId || first?.requestId || ''
  const techId = technicianId || first?.technicianId || ''
  const custId = customerId || first?.customerId || ''

  useEffect(() => { setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 80) }, [items.length])

  async function send() {
    const text = draft.trim()
    if (!text) return
    setSending(true)
    try {
      await post('/api/messages', { text, requestId: reqId, technicianId: techId, customerId: custId })
      setDraft('')
    } catch (e: any) { toast(e.message, 'err') } finally { setSending(false) }
  }

  const mine = (m: any) => m.senderId === user?.id

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: TOP, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={pop} hitSlop={10}><Text style={{ fontSize: 26, color: colors.text }}>‹</Text></Pressable>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: '700', color: colors.text }} numberOfLines={1}>{title || 'Chat'}</Text>
      </View>
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, gap: 8 }}>
        {loading ? <Loading /> : !items.length ? <Empty text="Say hello - the other side sees your message instantly." /> : items.map((m) => (
          <View key={m.id} style={{ alignSelf: mine(m) ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mine(m) ? colors.teal : colors.surface, borderRadius: 14, padding: 10, borderWidth: mine(m) ? 0 : 1, borderColor: colors.line }}>
            <Text style={{ color: mine(m) ? colors.onAccent : colors.text, fontSize: 15 }}>{m.text}</Text>
            <Text style={{ color: mine(m) ? colors.onAccent : colors.soft, fontSize: 10, marginTop: 3, opacity: 0.8 }}>{ago(m.createdAt)}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, paddingBottom: 18, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.surface }}>
        <View style={{ flex: 1 }}>
          <RNInput value={draft} onChange={setDraft} onSubmit={send} />
        </View>
        <Pressable onPress={send} disabled={sending || !draft.trim()} style={{ backgroundColor: colors.copper, borderRadius: 10, paddingHorizontal: 18, justifyContent: 'center', opacity: !draft.trim() ? 0.5 : 1 }}>
          <Text style={{ color: colors.onAccent, fontWeight: '700' }}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

function RNInput({ value, onChange, onSubmit }: { value: string; onChange: (s: string) => void; onSubmit: () => void }) {
  const { colors } = useApp()
  return (
    <TextInput value={value} onChangeText={onChange} onSubmitEditing={onSubmit} placeholder="Type a message" placeholderTextColor={colors.soft}
      style={{ backgroundColor: colors.surface2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.line }} />
  )
}
