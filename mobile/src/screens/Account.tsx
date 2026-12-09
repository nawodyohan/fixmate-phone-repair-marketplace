import React, { useState } from 'react'
import { Pressable, Text } from 'react-native'
import { useApp } from '../store'
import { post } from '../lib/api'
import { Btn, Card, Chip, Empty, Field, Page, Row, T } from '../ui'
import { ago } from '../theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export function Notifications() {
  const { pop, notifications, markAllRead, push, go, refreshNotifications } = useApp()

  async function open(n: any) {
    if (!n.read) { await post(`/api/notifications/${n.id}/read`).catch(() => undefined); refreshNotifications() }
    const link: string = n.link || ''
    const m = /^\/requests\/(.+)$/.exec(link)
    if (m) { push('request', { id: m[1] }); return }
    pop()
    if (link === '/messages') go('messages')
    else if (link.startsWith('/technician/leads') || link.startsWith('/technician/quotations')) go('home')
    else if (link.startsWith('/technician/jobs')) go('jobs')
  }

  return (
    <Page title="Notifications" onBack={pop} right={notifications.some((n) => !n.read) ? <Pressable onPress={markAllRead}><T color="teal" weight="600" size={14}>Mark all read</T></Pressable> : null}>
      {!notifications.length ? <Empty text="You are all caught up." /> : notifications.map((n) => (
        <Card key={n.id} onPress={() => open(n)} style={n.read ? undefined : { borderColor: '#c1743c' }}>
          <T weight={n.read ? '500' : '700'}>{n.title}</T>
          {n.body ? <T size={13} color="muted">{n.body}</T> : null}
          <T size={11} color="soft">{ago(n.createdAt)}</T>
        </Card>
      ))}
    </Page>
  )
}

export function Profile() {
  const { user, logout, updateUser, themePref, setThemePref, live, toast, colors } = useApp()
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try { await updateUser({ name, phone }); toast('Profile saved', 'ok') }
    catch (e: any) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  return (
    <Page title="Profile">
      <Card>
        <T weight="700" size={18}>{user?.name}</T>
        <T color="muted" size={13}>{user?.email} - {user?.role}</T>
        <T color="muted" size={13}>{user?.area}</T>
      </Card>
      <Card>
        <T weight="700">Live sync</T>
        <Text style={{ color: live ? colors.teal : colors.soft, fontWeight: '600' }}>{live ? '● Connected - changes from the web app and other phones appear instantly' : '○ Not connected'}</Text>
      </Card>
      <Card>
        <T weight="700">Appearance</T>
        <Row>{(['system', 'light', 'dark'] as const).map((t) => <Chip key={t} label={t[0].toUpperCase() + t.slice(1)} active={themePref === t} onPress={() => setThemePref(t)} />)}</Row>
      </Card>
      <Card>
        <T weight="700">Your details</T>
        <Field label="Name" value={name} onChangeText={setName} />
        <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Btn label="Save changes" onPress={save} busy={busy} />
      </Card>
      <Btn label="Sign out" kind="ghost" onPress={logout} />
    </Page>
  )
}

export function WebOnly() {
  const { user } = useApp()
  return (
    <Page title="Your workspace">
      <Card>
        <T weight="700">{user?.role === 'admin' ? 'Admin tools' : 'Supplier tools'} live in the web app</T>
        <T color="muted" size={14}>Open FixMate in your browser and sign in with the same account. Everything you change there shows up on this phone instantly.</T>
      </Card>
    </Page>
  )
}
