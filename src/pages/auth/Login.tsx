/** Sign in, with the demo accounts listed so the project can be marked quickly. */

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { Button, Field } from '../../components/ui'
import { IconArrowLeft } from '../../components/ui/Icons'

const DEMO = [
  { role: 'Customer', email: 'methsara@example.com', note: 'Repair requests, quotes, chat' },
  { role: 'Technician', email: 'fixpoint.mobile.care@example.com', note: 'Leads, quotations, earnings' },
  { role: 'Supplier', email: 'pettah.spare.centre@example.com', note: 'Spare-part stock' },
  { role: 'Admin', email: 'admin@fixmate.lk', note: 'Verification and moderation' },
]

export default function Login() {
  const { login, toast } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const user = await login(email.trim(), password)
      toast(`Welcome back, ${user.name.split(' ')[0]}`, 'ok')
      const home =
        user.role === 'technician' ? '/technician'
        : user.role === 'supplier' ? '/supplier'
        : user.role === 'admin' ? '/admin'
        : from
      navigate(home, { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function useDemo(demoEmail: string) {
    setEmail(demoEmail)
    setPassword('fixmate123')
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

        <h1 style={{ fontSize: 26 }}>Sign in</h1>
        <p className="muted mb-2">Pick up your repair requests, quotations and messages.</p>

        <form onSubmit={submit} className="stack">
          <Field label="Email address" required>
            <input
              className="input" type="email" autoComplete="email" required
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Field label="Password" required error={error}>
            <input
              className="input" type="password" autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <Button type="submit" size="lg" variant="copper" block loading={busy}>
            Sign in
          </Button>
        </form>

        <p className="small muted mt-2 center">
          New to FixMate? <Link to="/register">Create an account</Link>
        </p>
      </div>

      <div className="panel mt-2">
        <div className="panel-head"><h3>Demo accounts</h3></div>
        <div className="list">
          {DEMO.map((d) => (
            <button
              key={d.email}
              className="list-item"
              style={{ width: '100%', border: 0, cursor: 'pointer', textAlign: 'left', background: 'none' }}
              onClick={() => useDemo(d.email)}
            >
              <div className="body">
                <div className="title">{d.role}</div>
                <div className="sub">{d.email}</div>
              </div>
              <span className="tiny soft hide-sm">{d.note}</span>
            </button>
          ))}
        </div>
        <div className="panel-body" style={{ paddingTop: 0 }}>
          <p className="hint">
            Every demo account uses the password <b className="mono">fixmate123</b>.
            Click a row to fill the form.
          </p>
        </div>
      </div>
    </div>
  )
}
