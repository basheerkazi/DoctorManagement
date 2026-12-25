import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { api, auth } from './api'
import Icon from './pages/Icons'
import ThemeToggle from './pages/ThemeToggle'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Patients from './pages/Patients'
import PatientForm from './pages/PatientForm'
import PatientDetail from './pages/PatientDetail'
import Appointments from './pages/Appointments'
import VisitForm from './pages/VisitForm'
import PrescriptionPrint from './pages/PrescriptionPrint'
import Bills from './pages/Bills'
import BillForm from './pages/BillForm'
import ReceiptPrint from './pages/ReceiptPrint'
import Medicines from './pages/Medicines'
import VaccinationPrint from './pages/VaccinationPrint'
import HistoryPrint from './pages/HistoryPrint'
import Reports from './pages/Reports'
import Opd from './pages/Opd'
import Settings from './pages/Settings'

const NAV = [
  ['Clinic', [['/', 'Dashboard', 'dashboard'], ['/opd', 'OPD', 'stethoscope'], ['/appointments', 'Appointments', 'calendar'], ['/patients', 'Patients', 'users']]],
  ['Accounts', [['/bills', 'Bills', 'receipt'], ['/reports', 'Reports', 'chart']]],
  ['Setup', [['/medicines', 'Medicines', 'pill'], ['/settings', 'Settings', 'settings']]],
]

function Layout({ children }) {
  const nav = useNavigate()
  const loc = useLocation()
  const [clinic, setClinic] = useState(null)
  useEffect(() => { api.get('/settings').then(setClinic).catch(() => {}) }, [])
  const user = auth.user
  const name = user?.fullName || user?.username || ''
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || 'U'
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
  return (
    <div className="shell">
      <aside className="sidebar no-print">
        <div className="brand">
          <span className="brand-logo"><Icon name="cross" size={18} /></span>
          <span><strong>{clinic?.clinicName || 'ClinicDesk'}</strong><small>Clinic management</small></span>
        </div>
        <nav>
          {NAV.map(([group, links]) => (
            <div key={group} className="nav-group">
              <div className="nav-title">{group}</div>
              {links.map(([to, label, icon]) => (
                <NavLink key={to} to={to} end={to === '/'}><Icon name={icon} />{label}</NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button className="logout" onClick={() => { auth.clear(); nav('/login') }}><Icon name="logout" />Log out</button>
      </aside>
      <div className="main-col">
        <header className="topbar no-print">
          <div className="topbar-date"><Icon name="calendar" size={16} />{today}</div>
          <div className="topbar-user">
            <ThemeToggle />
            <div className="who">
              <strong>{clinic?.doctorName || name}</strong>
              <small>{clinic?.qualification || user?.role}</small>
            </div>
            <span className="avatar">{initials}</span>
          </div>
        </header>
        <main className="content" style={loc.pathname === '/opd' ? { maxWidth: 'none' } : {}}>{children}</main>
      </div>
    </div>
  )
}

function RequireAuth({ children }) {
  const loc = useLocation()
  if (!auth.token) return <Navigate to="/login" state={{ from: loc }} replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/print/prescription/:id" element={<RequireAuth><PrescriptionPrint /></RequireAuth>} />
      <Route path="/print/history/:id" element={<RequireAuth><HistoryPrint /></RequireAuth>} />
      <Route path="/print/vaccination/:id" element={<RequireAuth><VaccinationPrint /></RequireAuth>} />
      <Route path="/print/receipt/:id"element={<RequireAuth><ReceiptPrint /></RequireAuth>} />
      <Route path="*" element={
        <RequireAuth>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/opd" element={<Opd />} />
              <Route path="/patients" element={<Patients />} />
              <Route path="/patients/new" element={<PatientForm />} />
              <Route path="/patients/:id" element={<PatientDetail />} />
              <Route path="/patients/:id/edit" element={<PatientForm />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/visits/new" element={<VisitForm />} />
              <Route path="/visits/:id/edit" element={<VisitForm />} />
              <Route path="/bills" element={<Bills />} />
              <Route path="/bills/new" element={<BillForm />} />
              <Route path="/bills/:id/edit" element={<BillForm />} />
              <Route path="/medicines" element={<Medicines />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        </RequireAuth>
      } />
    </Routes>
  )
}
