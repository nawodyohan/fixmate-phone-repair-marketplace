/** Module 6.9 - the customer's repair requests, active repairs and history. */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAsync } from '../../utils/useAsync'
import { get } from '../../lib/api'
import {
  Badge, Button, EmptyState, Loading, StatusBadge, Tabs,
} from '../../components/ui'
import { IconClipboard, IconPlus, categoryIcon } from '../../components/ui/Icons'
import { lkrRange, timeAgo } from '../../utils/format'
import type { RepairRequest } from '../../types'

type Filter = 'all' | 'active' | 'open' | 'completed'

export default function MyRequests() {
  const { user } = useApp()
  const [filter, setFilter] = useState<Filter>('all')

  const { data, loading, error } = useAsync(
    () => get<{ items: RepairRequest[] }>('/api/requests'),
    [],
  )

  if (loading) return <div className="page"><Loading label="Loading your repairs" /></div>
  if (error) return <div className="page"><EmptyState title="Could not load your repairs" body={error} /></div>

  const items = data?.items || []
  const byFilter: Record<Filter, RepairRequest[]> = {
    all: items,
    open: items.filter((r) => ['open', 'quoted'].includes(r.status)),
    active: items.filter((r) => r.status === 'in_progress'),
    completed: items.filter((r) => ['completed', 'cancelled'].includes(r.status)),
  }
  const shown = byFilter[filter]

  return (
    <div className="page">
      <div className="row-between mb-2" style={{ flexWrap: 'wrap' }}>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div className="eyebrow">My repairs</div>
          <h1>{user?.role === 'technician' ? 'Repairs you are involved in' : 'Your repair requests'}</h1>
        </div>
        {user?.role === 'customer' && (
          <Link to="/requests/new" className="btn btn--copper">
            <IconPlus size={16} /> New repair request
          </Link>
        )}
      </div>

      <Tabs
        tabs={[
          { id: 'all', label: 'All', count: byFilter.all.length },
          { id: 'open', label: 'Awaiting quotes', count: byFilter.open.length },
          { id: 'active', label: 'In progress', count: byFilter.active.length },
          { id: 'completed', label: 'History', count: byFilter.completed.length },
        ]}
        value={filter}
        onChange={setFilter}
      />

      {shown.length === 0 ? (
        <EmptyState
          icon={<IconClipboard className="ic" />}
          title={filter === 'all' ? 'No repair requests yet' : 'Nothing in this list'}
          body={
            filter === 'all'
              ? 'Diagnose your phone to see what a repair should cost, then send the request to nearby technicians.'
              : 'Try another tab to see your other repairs.'
          }
          action={
            user?.role === 'customer'
              ? <Link to="/diagnose" className="btn btn--copper">Diagnose my phone</Link>
              : undefined
          }
        />
      ) : (
        <div className="stack-sm">
          {shown.map((r) => (
            <Link key={r.id} to={`/requests/${r.id}`} className="card card--link">
              <div className="row-between" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div className="row" style={{ gap: 12, minWidth: 0, flex: 1 }}>
                  <span className="avatar avatar--sm avatar--copper">
                    {categoryIcon(r.category || 'other')}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="card-title truncate">
                      {r.modelName} - {r.problemName}
                    </div>
                    <div className="tiny muted">
                      {r.area} - sent {timeAgo(r.createdAt)}
                      {r.technicianName && ` - with ${r.technicianName}`}
                    </div>
                    {r.notes && <p className="small muted clamp-2 mt-1">{r.notes}</p>}
                  </div>
                </div>

                <div className="right" style={{ minWidth: 150 }}>
                  <StatusBadge status={r.status} />
                  <div className="price price--sm mt-1">
                    {lkrRange(r.estimateLow, r.estimateHigh)}
                  </div>
                  <div className="tiny soft">estimate</div>
                  {(r.quotationCount ?? 0) > 0 && (
                    <Badge tone="copper" className="mt-1">
                      {r.quotationCount} quotation{r.quotationCount === 1 ? '' : 's'}
                    </Badge>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {user?.role === 'customer' && shown.length > 0 && (
        <div className="note mt-3">
          Need another repair? <Link to="/diagnose">Start a new diagnosis</Link> to get
          an estimate first, or <Link to="/requests/new">send a request directly</Link>.
        </div>
      )}
    </div>
  )
}
