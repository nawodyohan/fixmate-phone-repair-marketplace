import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native'
import { useApp } from './store'
import { STATUS_LABEL } from './theme'

/* eslint-disable @typescript-eslint/no-explicit-any */
export const TOP = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 50

/** Loads data, and quietly reloads whenever the web app or another phone changes something. */
export function useLive<T>(loader: () => Promise<T>, deps: any[] = []) {
  const { tick } = useApp()
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const callId = useRef(0)

  const load = useCallback((silent: boolean) => {
    const id = ++callId.current
    if (!silent) { setLoading(true); setError(null) }
    loader().then((r) => {
      if (id !== callId.current) return
      setData(r); setLoading(false); setError(null)
    }).catch((e: Error) => {
      if (id !== callId.current || silent) return
      setError(e.message || 'Something went wrong'); setLoading(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { load(false); return () => { callId.current++ } }, [load])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    load(true)
  }, [tick, load])

  return { data, loading, error, reload: () => load(false) }
}

export function Page({ title, onBack, right, children, scroll = true, onRefresh }: {
  title?: string; onBack?: () => void; right?: React.ReactNode; children: React.ReactNode
  scroll?: boolean; onRefresh?: () => void
}) {
  const { colors, isDark } = useApp()
  const [refreshing, setRefreshing] = useState(false)
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      <View style={{ paddingTop: TOP, paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={10} style={{ paddingRight: 4 }}>
            <Text style={{ fontSize: 26, color: colors.text }}>‹</Text>
          </Pressable>
        ) : null}
        <Text style={{ flex: 1, fontSize: 22, fontWeight: '700', color: colors.text }} numberOfLines={1}>{title}</Text>
        {right}
      </View>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40, gap: 12 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? (
            <RefreshControl refreshing={refreshing} tintColor={colors.teal} onRefresh={() => {
              setRefreshing(true); onRefresh(); setTimeout(() => setRefreshing(false), 600)
            }} />) : undefined}
        >
          {children}
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
    </View>
  )
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { colors } = useApp()
  const body = (
    <View style={[{ backgroundColor: colors.surface, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, padding: 14, gap: 6 }, style]}>
      {children}
    </View>
  )
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>{body}</Pressable> : body
}

export function T({ children, size = 15, weight = '400', color, style, lines }: {
  children: React.ReactNode; size?: number; weight?: '400' | '500' | '600' | '700'; color?: 'muted' | 'soft' | 'copper' | 'teal' | 'red' | 'text'
  style?: any; lines?: number
}) {
  const { colors } = useApp()
  return <Text numberOfLines={lines} style={[{ fontSize: size, fontWeight: weight, color: colors[color || 'text'] }, style]}>{children}</Text>
}

export function Btn({ label, onPress, kind = 'primary', busy, disabled, small }: {
  label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'teal'; busy?: boolean; disabled?: boolean; small?: boolean
}) {
  const { colors } = useApp()
  const bg = kind === 'primary' ? colors.copper : kind === 'teal' ? colors.teal : kind === 'danger' ? colors.red : 'transparent'
  const fg = kind === 'ghost' ? colors.text : colors.onAccent
  return (
    <Pressable
      onPress={onPress} disabled={busy || disabled}
      style={({ pressed }) => ({
        backgroundColor: bg, borderRadius: 10, paddingVertical: small ? 9 : 13, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center',
        borderWidth: kind === 'ghost' ? 1 : 0, borderColor: colors.line, opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
      })}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 14 : 16 }}>{label}</Text>}
    </Pressable>
  )
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const { colors } = useApp()
  return (
    <Pressable onPress={onPress} style={{
      paddingVertical: 7, paddingHorizontal: 13, borderRadius: 20, borderWidth: 1,
      borderColor: active ? colors.teal : colors.line, backgroundColor: active ? colors.tealSoft : colors.surface,
    }}>
      <Text style={{ color: active ? colors.teal : colors.muted, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  )
}

export function Field(props: TextInputProps & { label?: string }) {
  const { colors } = useApp()
  const { label, style, ...rest } = props
  return (
    <View style={{ gap: 5 }}>
      {label ? <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.soft}
        {...rest}
        style={[{
          backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 10,
          paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 9, color: colors.text, fontSize: 16,
        }, style]}
      />
    </View>
  )
}

export function Pill({ status }: { status: string }) {
  const { colors } = useApp()
  const map: Record<string, [string, string]> = {
    open: [colors.tealSoft, colors.teal], quoted: [colors.amberSoft, colors.amber], in_progress: [colors.copperSoft, colors.copper],
    completed: [colors.tealSoft, colors.teal], cancelled: [colors.redSoft, colors.red], pending: [colors.amberSoft, colors.amber],
    accepted: [colors.tealSoft, colors.teal], declined: [colors.redSoft, colors.red], withdrawn: [colors.redSoft, colors.red],
  }
  const [bg, fg] = map[status] || [colors.surface2, colors.muted]
  return (
    <View style={{ backgroundColor: bg, borderRadius: 20, paddingVertical: 3, paddingHorizontal: 10, alignSelf: 'flex-start' }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{STATUS_LABEL[status] || status}</Text>
    </View>
  )
}

export const Stars = ({ value }: { value: number }) => {
  const { colors } = useApp()
  const full = Math.round(Number(value) || 0)
  return <Text style={{ color: colors.amber, fontSize: 14 }}>{'★'.repeat(full)}{'☆'.repeat(5 - full)}</Text>
}

export function Loading() {
  const { colors } = useApp()
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={colors.teal} /></View>
}

export function Empty({ text }: { text: string }) {
  return <View style={{ padding: 30, alignItems: 'center' }}><T color="muted" style={{ textAlign: 'center' }}>{text}</T></View>
}

export function ErrorBox({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const { colors } = useApp()
  return (
    <Card style={{ backgroundColor: colors.redSoft }}>
      <T color="red" weight="600">{text}</T>
      {onRetry ? <Btn label="Try again" kind="ghost" small onPress={onRetry} /> : null}
    </Card>
  )
}

export function Row({ children, gap = 8, wrap }: { children: React.ReactNode; gap?: number; wrap?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }}>{children}</View>
}

export function Hscroll({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  )
}
