/** Registration for all three public roles: customer, technician, supplier. */

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Button, Field } from '../../components/ui'
import { IconArrowLeft, IconUser, IconWrench, IconStore } from '../../components/ui/Icons'
import { ApiError } from '../../lib/api'
import type { Role } from '../../types'

const ROLES: { id: Role; label: string; sub: string; icon: JSX.Element }[] = [
  { id: 'customer', label: 'Customer', sub: 'Get your phone repaired', icon: <IconUser /> },
  { id: 'technician', label: 'Technician', sub: 'Receive repair leads', icon: <IconWrench /> },
  { id: 'supplier', label: 'Parts supplier', sub: 'List spare parts', icon: <IconStore /> },
]

export default function Register() {
  const { register, catalog, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [role, setRole] = useState<Role>((params.get('role') as Role) || 'customer')
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '', area: 'Colombo 06 - Wellawatte',
    shopName: '', about: '', workingHours: '', yearsExperience: '',
    serviceChargeLow: '', serviceChargeHigh: '',
  })
  const [categories, setCategories] = useState<string[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  function toggleCategory(id: string) {
    setCategories((list) => list.includes(id) ? list.filter((c) => c !== id) : [...list, id])
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const user = await register({
        ...form,
        role,
        categories,
        yearsExperience: form.yearsExperience ? Number(form.yearsExperience) : undefined,
        serviceChargeLow: form.serviceChargeLow ? Number(form.serviceChargeLow) : undefined,
        serviceChargeHigh: form.serviceChargeHigh ? Number(form.serviceChargeHigh) : undefined,
      })
      toast(`Welcome to FixMate, ${user.name.split(' ')[0]}`, 'ok')
      navigate(
        role === 'technician' ? '/technician' : role === 'supplier' ? '/supplier' : '/',
        { replace: true },
      )
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(err.details)
      else toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page page--narrow" style={{ paddingTop: 48 }}>
      <Link to="/" className="btn btn--ghost btn--sm mb-2">
        <IconArrowLeft size={15} /> Back to FixMate
      </Link>

      <div className="card card--pad-lg">
        <div className="brand mb-2">
          <span className="brand-mark">F</span>
          <span className="brand-name">Fix<span>Mate</span></span>
        </div>

        <h1 style={{ fontSize: 26 }}>Create your account</h1>
        <p className="muted mb-2">It takes a minute and costs nothing.</p>

        <div className="grid grid-3 mb-2" style={{ gap: 10 }}>
          {ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`option ${role === r.id ? 'is-selected' : ''}`.trim()}
              style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}
              onClick={() => setRole(r.id)}
            >
              <span style={{ color: 'var(--copper)' }}>{r.icon}</span>
              <span className="option-title">{r.label}</span>
              <span className="option-sub">{r.sub}</span>
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="stack">
          <Field label={role === 'customer' ? 'Full name' : 'Your name'} required error={errors.name}>
            <input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>

          {role !== 'customer' && (
            <Field label={role === 'technician' ? 'Shop name' : 'Business name'} required>
              <input
                className="input" required value={form.shopName}
                placeholder={role === 'technician' ? 'FixPoint Mobile Care' : 'Lanka Mobile Parts'}
                onChange={(e) => set('shopName', e.target.value)}
              />
            </Field>
          )}

          <div className="grid grid-2" style={{ gap: 12 }}>
            <Field label="Email address" required error={errors.email}>
              <input
                className="input" type="email" autoComplete="email" required
                value={form.email} onChange={(e) => set('email', e.target.value)}
              />
            </Field>
            <Field label="Mobile number" required>
              <input
                className="input" required placeholder="+94 77 123 4567"
                value={form.phone} onChange={(e) => set('phone', e.target.value)}
              />
            </Field>
          </div>

          <Field label="Password" required error={errors.password} hint="At least 6 characters.">
            <input
              className="input" type="password" autoComplete="new-password" required minLength={6}
              value={form.password} onChange={(e) => set('password', e.target.value)}
            />
          </Field>

          <Field label="Your area">
            <select className="select" value={form.area} onChange={(e) => set('area', e.target.value)}>
              {(catalog?.areas || []).map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
            </select>
          </Field>

          {role === 'technician' && (
            <>
              <Field label="What do you repair?" hint="Customers filter by these categories.">
                <div className="row-wrap">
                  {(catalog?.repairCategories || []).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`chip ${categories.includes(c.id) ? 'is-active' : ''}`.trim()}
                      onClick={() => toggleCategory(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid grid-2" style={{ gap: 12 }}>
                <Field label="Service charge from (LKR)">
                  <input
                    className="input" type="number" placeholder="1500"
                    value={form.serviceChargeLow} onChange={(e) => set('serviceChargeLow', e.target.value)}
                  />
                </Field>
                <Field label="Service charge up to (LKR)">
                  <input
                    className="input" type="number" placeholder="6000"
                    value={form.serviceChargeHigh} onChange={(e) => set('serviceChargeHigh', e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-2" style={{ gap: 12 }}>
                <Field label="Years of experience">
                  <input
                    className="input" type="number" min={0}
                    value={form.yearsExperience} onChange={(e) => set('yearsExperience', e.target.value)}
                  />
                </Field>
                <Field label="Working hours">
                  <input
                    className="input" placeholder="Mon-Sat, 9.00 AM - 6.00 PM"
                    value={form.workingHours} onChange={(e) => set('workingHours', e.target.value)}
                  />
                </Field>
              </div>

              <Field label="About your shop" hint="What you specialise in, your warranty, anything that builds trust.">
                <textarea className="textarea" value={form.about} onChange={(e) => set('about', e.target.value)} maxLength={600} />
              </Field>

              <div className="note note--amber">
                New technician accounts start unverified. FixMate confirms your identity
                and workshop before the verified badge appears on your profile.
              </div>
            </>
          )}

          {role === 'supplier' && (
            <Field label="Opening hours">
              <input
                className="input" placeholder="Mon-Sat, 9.00 AM - 6.00 PM"
                value={form.workingHours} onChange={(e) => set('workingHours', e.target.value)}
              />
            </Field>
          )}

          <Button type="submit" size="lg" variant="copper" block loading={busy}>
            Create account
          </Button>
        </form>

        <p className="small muted mt-2 center">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
