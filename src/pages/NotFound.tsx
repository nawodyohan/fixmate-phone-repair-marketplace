import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui'

export default function NotFound() {
  return (
    <div className="page page--narrow" style={{ paddingTop: 60 }}>
      <EmptyState
        title="That page does not exist"
        body="The link may be out of date. Start again from the home screen, or diagnose your phone."
        action={
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn">Back to home</Link>
            <Link to="/diagnose" className="btn btn--outline">Diagnose my phone</Link>
          </div>
        }
      />
    </div>
  )
}
