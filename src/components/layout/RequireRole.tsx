/** Route guard: sends signed-out visitors to the sign-in page. */

import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useApp } from '../../context/AppContext'
import { Loading, EmptyState, Button } from '../ui'
import type { Role } from '../../types'

export default function RequireRole({
  roles, children,
}: { roles?: Role[]; children: ReactNode }) {
  const { user, ready } = useApp()
  const location = useLocation()

  if (!ready) return <div className="page"><Loading label="Checking your session" /></div>

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="page page--narrow">
        <EmptyState
          title="This area is not for your account"
          body={`You are signed in as a ${user.role}. This page is for ${roles.join(' or ')} accounts.`}
          action={<Button onClick={() => window.history.back()}>Go back</Button>}
        />
      </div>
    )
  }

  return <>{children}</>
}
