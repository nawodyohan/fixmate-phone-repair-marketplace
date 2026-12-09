/**
 * Module 6.11 - admin panel.
 * Verification, moderation, user management and an overview of the platform.
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get, patch } from '../../lib/api'
import {
  Badge, Button, EmptyState, Loading, Stars, Stat, StatusBadge, Tabs,
} from '../../components/ui'
import { IconShield, IconCheck, IconX } from '../../components/ui/Icons'
import { lkrRange, shortDate, timeAgo } from '../../utils/format'
import type { RepairRequest, Report, Review, Technician, User } from '../../types'

type Overview = {
  counts: Record<string, number>
  byStatus: Record<string, number>
  byCategory: Record<string, number>
  recentRequests: RepairRequest[]
}

type Tab = 'overview' | 'technicians' | 'users' | 'reviews' | 'reports'

export default function AdminPanel() {
  const { catalog, toast } = useApp()
  const [tab, setTab] = useState<Tab>('overview')
  const [busy, setBusy] = useState(false)

  const overview = useAsync(() => get<Overview>('/api/admin/overview'), [])
  const technicians = useAsync(() => get<{ items: Technician[] }>('/api/technicians', { perPage: 60 }), [])
  const users = useAsync(() => get<{ items: User[] }>('/api/admin/users'), [])
  const reviews = useAsync(() => get<{ items: Review[] }>('/api/admin/reviews'), [])
  const reports = useAsync(() => get<{ items: Report[] }>('/api/admin/reports'), [])

  if (overview.loading) return <div className="page"><Loading label="Loading the admin panel" /></div>
  if (overview.error || !overview.data) {
    return <div className="page"><EmptyState title="Could not load the admin panel" body={overview.error || ''} /></div>
  }

  const { counts, byStatus, byCategory, recentRequests } = overview.data

  async function run(fn: () => Promise<unknown>, message: string, reloads: (() => void)[]) {
    setBusy(true)
    try {
      await fn()
      toast(message, 'ok')
      reloads.forEach((r) => r())
    } catch (err) {
      toast((err as Error).message, 'err')
    } finally {
      setBusy(false)
    }
  }

  const maxCategory = Math.max(1, ...Object.values(byCategory))

  return (
    <div className="page page--wide">
      <div className="page-head">
        <div className="eyebrow">Admin</div>
        <h1>FixMate control panel</h1>
        <p className="lede">
          Verify technicians, moderate reviews and handle reports. Everything here
          affects what customers see.
        </p>
      </div>

      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'technicians', label: 'Technicians', count: counts.technicians },
          { id: 'users', label: 'Users', count: counts.users },
          { id: 'reviews', label: 'Reviews', count: counts.reviews },
          { id: 'reports', label: 'Reports', count: counts.openReports },
        ]}
        value={tab}
        onChange={setTab}
      />

      {/* ---------------------------------------------------------- overview */}
      {tab === 'overview' && (
        <div className="stack-lg">
          <div className="grid grid-4">
            <Stat k="Customers" v={counts.users} d="registered accounts" />
            <Stat k="Technicians" v={counts.technicians} d={`${counts.verifiedTechnicians} verified`} tone="teal" />
            <Stat k="Repair requests" v={counts.requests} d={`${counts.quotations} quotations sent`} tone="copper" />
            <Stat k="Open reports" v={counts.openReports} d="awaiting a decision" />
          </div>

          <div className="grid grid-2">
            <div className="panel">
              <div className="panel-head"><h3>Requests by status</h3></div>
              <div className="panel-body stack-sm">
                {Object.entries(byStatus).map(([status, count]) => (
                  <div key={status}>
                    <div className="row-between small mb-1">
                      <StatusBadge status={status} />
                      <b>{count}</b>
                    </div>
                    <div className="meter">
                      <i style={{ width: `${(count / Math.max(1, counts.requests)) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head"><h3>Most common faults</h3></div>
              <div className="panel-body stack-sm">
                {Object.entries(byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, count]) => (
                    <div key={category}>
                      <div className="row-between small mb-1">
                        <span className="muted">
                          {catalog?.repairCategories.find((c) => c.id === category)?.label || category}
                        </span>
                        <b>{count}</b>
                      </div>
                      <div className="meter">
                        <i style={{ width: `${(count / maxCategory) * 100}%`, background: 'var(--copper)' }} />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><h3>Latest repair requests</h3></div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Fault</th>
                    <th>Area</th>
                    <th className="num">Estimate</th>
                    <th>Status</th>
                    <th>Sent</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.map((r) => (
                    <tr key={r.id}>
                      <td className="bold">{r.customerName}</td>
                      <td className="muted">{r.modelName}</td>
                      <td className="muted">{r.problemName}</td>
                      <td className="muted small">{r.area}</td>
                      <td className="num nowrap">{lkrRange(r.estimateLow, r.estimateHigh)}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="muted small nowrap">{timeAgo(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- technicians */}
      {tab === 'technicians' && (
        <div className="panel">
          <div className="panel-head">
            <h3>Technician verification</h3>
            <span className="count small muted">
              {technicians.data?.items.filter((t) => !t.verified).length} awaiting verification
            </span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Shop</th>
                  <th>Area</th>
                  <th>Categories</th>
                  <th className="num">Rating</th>
                  <th className="num">Repairs</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(technicians.data?.items || []).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link to={`/technicians/${t.id}`} className="bold" style={{ color: 'var(--ink)' }}>
                        {t.shopName}
                      </Link>
                      <div className="tiny muted">{t.name}</div>
                    </td>
                    <td className="muted small">{t.area}</td>
                    <td className="tiny muted">{t.categories.length} types</td>
                    <td className="num">{t.rating ? t.rating.toFixed(1) : '-'}</td>
                    <td className="num">{t.completedRepairs.toLocaleString()}</td>
                    <td>
                      {t.verified
                        ? <Badge tone="teal"><IconShield size={11} /> Verified</Badge>
                        : <Badge tone="amber">Unverified</Badge>}
                    </td>
                    <td className="right">
                      <Button
                        size="sm"
                        variant={t.verified ? 'ghost' : 'teal'}
                        loading={busy}
                        onClick={() => run(
                          () => patch(`/api/technicians/${t.id}`, { verified: !t.verified }),
                          t.verified ? 'Verification removed' : `${t.shopName} verified`,
                          [technicians.reload, overview.reload],
                        )}
                      >
                        {t.verified ? 'Remove badge' : 'Verify'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------- users */}
      {tab === 'users' && (
        <div className="panel">
          <div className="panel-head"><h3>All accounts</h3></div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Area</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {(users.data?.items || []).map((u) => (
                  <tr key={u.id}>
                    <td className="bold">{u.name}</td>
                    <td className="muted small">{u.email}</td>
                    <td><Badge tone={u.role === 'admin' ? 'ink' : 'default'}>{u.role}</Badge></td>
                    <td className="muted small">{u.area}</td>
                    <td className="muted small nowrap">{shortDate(u.joined)}</td>
                    <td>
                      {u.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="teal">Active</Badge>}
                    </td>
                    <td className="right">
                      {u.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant={u.blocked ? 'teal' : 'ghost'}
                          loading={busy}
                          onClick={() => run(
                            () => patch(`/api/admin/users/${u.id}`, { blocked: !u.blocked }),
                            u.blocked ? 'Account unblocked' : 'Account blocked',
                            [users.reload],
                          )}
                        >
                          {u.blocked ? 'Unblock' : 'Block'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------ reviews */}
      {tab === 'reviews' && (
        <div className="stack-sm">
          {(reviews.data?.items || []).map((r) => (
            <div
              key={r.id}
              className="card"
              style={{ background: r.hidden ? 'var(--surface-2)' : undefined, opacity: r.hidden ? 0.75 : 1 }}
            >
              <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div className="row-wrap" style={{ gap: 8 }}>
                    <b>{r.authorName}</b>
                    <span className="muted small">on</span>
                    <Link to={`/technicians/${r.technicianId}`}>{r.technicianName}</Link>
                    {r.hidden && <Badge tone="red">Hidden</Badge>}
                    {r.verified && <Badge tone="teal"><IconCheck size={11} /> Verified repair</Badge>}
                  </div>
                  <Stars value={r.rating} />
                  <p className="small mt-1">{r.text}</p>
                  <div className="tiny soft mt-1">{shortDate(r.date)}</div>
                </div>
                <Button
                  size="sm"
                  variant={r.hidden ? 'teal' : 'ghost'}
                  loading={busy}
                  onClick={() => run(
                    () => patch(`/api/admin/reviews/${r.id}`, { hidden: !r.hidden }),
                    r.hidden ? 'Review restored' : 'Review hidden',
                    [reviews.reload, overview.reload],
                  )}
                >
                  {r.hidden ? 'Restore' : 'Hide review'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ------------------------------------------------------------ reports */}
      {tab === 'reports' && (
        (reports.data?.items || []).length === 0 ? (
          <EmptyState title="No reports" body="Reported users, technicians and reviews appear here." />
        ) : (
          <div className="stack-sm">
            {(reports.data?.items || []).map((rep) => (
              <div key={rep.id} className="card">
                <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="row-wrap" style={{ gap: 8 }}>
                      <Badge tone="copper">{rep.subjectType}</Badge>
                      <b>{rep.subject}</b>
                      {rep.resolved
                        ? <Badge tone="teal"><IconCheck size={11} /> Resolved</Badge>
                        : <Badge tone="amber">Open</Badge>}
                    </div>
                    <p className="small mt-1">{rep.reason}</p>
                    <div className="tiny soft mt-1">
                      Reported by {rep.reportedBy} - {shortDate(rep.date)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={rep.resolved ? 'ghost' : 'teal'}
                    loading={busy}
                    onClick={() => run(
                      () => patch(`/api/admin/reports/${rep.id}`, { resolved: !rep.resolved }),
                      rep.resolved ? 'Report reopened' : 'Report resolved',
                      [reports.reload, overview.reload],
                    )}
                  >
                    {rep.resolved ? <><IconX size={14} /> Reopen</> : <><IconCheck size={14} /> Mark resolved</>}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}
