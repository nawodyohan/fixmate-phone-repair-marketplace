import React from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { AppProvider, useApp } from './src/store'
import { TOP } from './src/ui'
import Auth from './src/screens/Auth'
import Home from './src/screens/Home'
import Diagnose from './src/screens/Diagnose'
import { Technicians, TechnicianDetail } from './src/screens/Technicians'
import Parts from './src/screens/Parts'
import { Requests, RequestDetail } from './src/screens/Requests'
import { Messages, Chat } from './src/screens/Messages'
import { Notifications, Profile, WebOnly } from './src/screens/Account'
import { Leads, Jobs } from './src/screens/TechWork'

/* eslint-disable @typescript-eslint/no-explicit-any */
const TABS: Record<string, [string, string, string][]> = {
  customer: [['home', 'Home', '🏠'], ['technicians', 'Shops', '🛠'], ['requests', 'Repairs', '📋'], ['messages', 'Chat', '💬'], ['profile', 'Me', '👤']],
  technician: [['home', 'Leads', '📥'], ['jobs', 'Jobs', '🧰'], ['messages', 'Chat', '💬'], ['profile', 'Me', '👤']],
  other: [['home', 'Home', '🏠'], ['profile', 'Me', '👤']],
}

function renderTab(tab: string, role: string) {
  if (role === 'technician') {
    if (tab === 'jobs') return <Jobs />
    if (tab === 'messages') return <Messages />
    if (tab === 'profile') return <Profile />
    return <Leads />
  }
  if (role === 'customer') {
    if (tab === 'technicians') return <Technicians />
    if (tab === 'parts') return <Parts />
    if (tab === 'requests') return <Requests />
    if (tab === 'messages') return <Messages />
    if (tab === 'profile') return <Profile />
    return <Home />
  }
  return tab === 'profile' ? <Profile /> : <WebOnly />
}

function renderStack(name: string, p: any) {
  switch (name) {
    case 'diagnose': return <Diagnose />
    case 'technician': return <TechnicianDetail id={p.id} />
    case 'request': return <RequestDetail id={p.id} />
    case 'chat': return <Chat {...p} />
    case 'notifications': return <Notifications />
    case 'parts': return <Parts />
    default: return null
  }
}

function Toast() {
  const { toastMsg, colors } = useApp()
  if (!toastMsg) return null
  const bg = toastMsg.tone === 'err' ? colors.red : toastMsg.tone === 'ok' ? colors.teal : colors.text
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: TOP - 6, left: 14, right: 14, backgroundColor: bg, borderRadius: 12, padding: 12, zIndex: 50 }}>
      <Text style={{ color: colors.onAccent === '#ffffff' ? '#fff' : '#12171d', fontWeight: '600' }}>{toastMsg.text}</Text>
    </View>
  )
}

function Shell() {
  const { user, ready, tab, stack, go, colors, unread } = useApp()
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}><ActivityIndicator color={colors.teal} /></View>
  if (!user) return <><Auth /><Toast /></>

  const role = user.role === 'customer' || user.role === 'technician' ? user.role : 'other'
  const top = stack[stack.length - 1]
  const tabs = TABS[role]

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        {top ? renderStack(top.name, top.params || {}) : renderTab(tab, role)}
      </View>
      {top?.name === 'chat' ? null : (
        <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.line, paddingBottom: 14, paddingTop: 8 }}>
          {tabs.map(([key, label, icon]) => {
            const active = !top && tab === key
            return (
              <Pressable key={key} onPress={() => go(key)} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                <Text style={{ fontSize: 20, opacity: active ? 1 : 0.55 }}>{icon}</Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: active ? colors.copper : colors.soft }}>{label}</Text>
                {key === 'profile' && unread > 0 ? <View style={{ position: 'absolute', top: -2, right: '30%', width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red }} /> : null}
              </Pressable>
            )
          })}
        </View>
      )}
      <Toast />
    </View>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
