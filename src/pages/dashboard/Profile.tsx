/** Profile settings - name, contact details, area and password. */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Badge, Button, Field } from '../../components/ui'
import { IconLogout, IconShield } from '../../components/ui/Icons'
import { shortDate } from '../../utils/format'

export default function Profile() {
  const { user, updateUser, catalog, logout, toast } = useApp()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    area: user?.area || '',
  })
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await updateUser({ ...form, ...(password ? { password } : {}) })
      setPassword('')
      toast('Profile updated', 'ok')
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  const dashboard =
    user?.role === 'technician' ? '/technician'
    : user?.role === 'supplier' ? '/supplier'
    : user?.role === 'admin' ? '/admin'
    : '/dashboard'

  return (
    <div className="page page--narrow">
      <div className="page-head">
        <div className="eyebrow">Profile</div>
        <h1>Your account</h1>
      </div>

      <div className="stack">
        <div className="card row-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="bold">{user?.name}</div>
            <div className="small muted">{user?.email}</div>
            <div className="row-wrap mt-1">
              <Badge tone="teal">{user?.role}</Badge>
              <span className="tiny soft">Member since {shortDate(user?.joined)}</span>
            </div>
          </div>
          <Link to={dashboard} className="btn btn--outline btn--sm">Open my dashboard</Link>
        </div>

        <form onSubmit={save} className="card card--pad-lg stack">
          <h3>Personal details</h3>

          <Field label="Full name">
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>

          <Field label="Mobile number" hint="Shared only with technicians you contact.">
            <input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </Field>

          <Field label="Your area">
            <select className="select" value={form.area} onChange={(e) => set('area', e.target.value)}>
              {(catalog?.areas || []).map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
            </select>
          </Field>

          <hr className="divider" />

          <h3>Change password</h3>
          <Field label="New password" hint="Leave blank to keep your current password.">
            <input
              className="input" type="password" autoComplete="new-password" minLength={6}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <Button type="submit" variant="copper" loading={busy}>Save changes</Button>
        </form>

        <div className="card">
          <h3 className="mb-1">Privacy</h3>
          <p className="small muted">
            FixMate stores your repair requests, quotations and messages so you can
            come back to them. Your phone number is shown to a technician only after
            you contact them or accept their quotation.
          </p>
          <div className="note note--teal mt-2">
            <IconShield size={14} /> Report a technician or a review from their profile
            page and an administrator will look into it.
          </div>
        </div>

        <Button
          variant="outline"
          onClick={() => { logout(); navigate('/') }}
        >
          <IconLogout size={15} /> Sign out
        </Button>
      </div>
    </div>
  )
}
