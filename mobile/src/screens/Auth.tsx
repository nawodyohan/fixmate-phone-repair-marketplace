import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { useApp } from '../store'
import { configured } from '../lib/supabase'
import { Btn, Card, Chip, Field, Row, T, TOP } from '../ui'

export default function Auth() {
  const { colors, login, register } = useApp()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [role, setRole] = useState<'customer' | 'technician'>('customer')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [shop, setShop] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    setBusy(true); setError('')
    try {
      if (mode === 'in') await login(email.trim(), password)
      else await register({ name, email, password, phone, role, shopName: shop, categories: role === 'technician' ? ['display', 'battery', 'charging'] : [] })
    } catch (e: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
      const d = e?.details ? Object.values(e.details).join(' ') : ''
      setError(d || e?.message || 'Could not sign in')
    } finally { setBusy(false) }
  }

  const demo = (em: string) => { setMode('in'); setEmail(em); setPassword('fixmate123') }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: TOP + 24, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4, marginBottom: 6 }}>
          <Text style={{ fontSize: 34, fontWeight: '800', color: colors.text }}>Fix<Text style={{ color: colors.copper }}>Mate</Text></Text>
          <T color="muted">Mobile repair and technician finder</T>
        </View>

        {!configured ? (
          <Card style={{ backgroundColor: colors.amberSoft }}>
            <T weight="700">Supabase is not connected yet</T>
            <T size={13} color="muted">Copy .env.example to .env in the mobile folder, paste your Supabase URL and anon key, then restart Expo (npx expo start -c).</T>
          </Card>
        ) : null}

        <Card>
          <Row>
            <Chip label="Sign in" active={mode === 'in'} onPress={() => setMode('in')} />
            <Chip label="Create account" active={mode === 'up'} onPress={() => setMode('up')} />
          </Row>
          {mode === 'up' ? (
            <>
              <Row>
                <Chip label="I need a repair" active={role === 'customer'} onPress={() => setRole('customer')} />
                <Chip label="I fix phones" active={role === 'technician'} onPress={() => setRole('technician')} />
              </Row>
              <Field label="Full name" value={name} onChangeText={setName} />
              <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              {role === 'technician' ? <Field label="Shop name" value={shop} onChangeText={setShop} /> : null}
            </>
          ) : null}
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          {error ? <T color="red" size={13}>{error}</T> : null}
          <Btn label={mode === 'in' ? 'Sign in' : 'Create account'} onPress={submit} busy={busy} />
        </Card>

        <Card>
          <T weight="700" size={14}>Demo accounts (password fixmate123)</T>
          <Pressable onPress={() => demo('methsara@example.com')}><T color="teal">Customer: methsara@example.com</T></Pressable>
          <Pressable onPress={() => demo('fixpoint.mobile.care@example.com')}><T color="teal">Technician: fixpoint.mobile.care@example.com</T></Pressable>
          <T size={12} color="soft">Tap a line to fill the form. Sign in as the customer on one device and the technician on another, then watch a new repair request appear live.</T>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
