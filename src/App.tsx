/** Routing table. Pages are lazily loaded so the first paint stays small. */

import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/layout/Layout'
import RequireRole from './components/layout/RequireRole'
import { Loading } from './components/ui'

const Home = lazy(() => import('./pages/Home'))
const Diagnose = lazy(() => import('./pages/diagnose/Diagnose'))
const TechnicianBrowser = lazy(() => import('./pages/technicians/TechnicianBrowser'))
const TechnicianDetail = lazy(() => import('./pages/technicians/TechnicianDetail'))
const PartBrowser = lazy(() => import('./pages/parts/PartBrowser'))
const PartDetail = lazy(() => import('./pages/parts/PartDetail'))
const NewRequest = lazy(() => import('./pages/requests/NewRequest'))
const MyRequests = lazy(() => import('./pages/requests/MyRequests'))
const RequestDetail = lazy(() => import('./pages/requests/RequestDetail'))
const Messages = lazy(() => import('./pages/messages/Messages'))
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const CustomerDashboard = lazy(() => import('./pages/dashboard/CustomerDashboard'))
const Profile = lazy(() => import('./pages/dashboard/Profile'))
const TechnicianDashboard = lazy(() => import('./pages/technician/TechnicianDashboard'))
const SupplierDashboard = lazy(() => import('./pages/supplier/SupplierDashboard'))
const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'))
const NotFound = lazy(() => import('./pages/NotFound'))

/** Every navigation starts at the top of the page. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<div className="page"><Loading /></div>}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/diagnose" element={<Diagnose />} />
            <Route path="/technicians" element={<TechnicianBrowser />} />
            <Route path="/technicians/:id" element={<TechnicianDetail />} />
            <Route path="/parts" element={<PartBrowser />} />
            <Route path="/parts/:id" element={<PartDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/requests/new" element={
              <RequireRole roles={['customer']}><NewRequest /></RequireRole>
            } />
            <Route path="/requests" element={
              <RequireRole><MyRequests /></RequireRole>
            } />
            <Route path="/requests/:id" element={
              <RequireRole><RequestDetail /></RequireRole>
            } />
            <Route path="/messages" element={
              <RequireRole><Messages /></RequireRole>
            } />
            <Route path="/dashboard" element={
              <RequireRole roles={['customer']}><CustomerDashboard /></RequireRole>
            } />
            <Route path="/profile" element={
              <RequireRole><Profile /></RequireRole>
            } />
            <Route path="/technician/*" element={
              <RequireRole roles={['technician']}><TechnicianDashboard /></RequireRole>
            } />
            <Route path="/supplier/*" element={
              <RequireRole roles={['supplier']}><SupplierDashboard /></RequireRole>
            } />
            <Route path="/admin/*" element={
              <RequireRole roles={['admin']}><AdminPanel /></RequireRole>
            } />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
