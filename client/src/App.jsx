import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { auth } from './api'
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
import Reports from './pages/Reports'
import Opd from './pages/Opd'
import Settings from './pages/Settings'

function Layout({ children }) {
  const nav = useNavigate()
  const loc = useLocation()
  const links = [
    ['/', 'Dashboard'], ['/opd', 'OPD'], ['/appointments', 'Appointments'], ['/patients', 'Patients'],
    ['/bills', 'Bills'], ['/medicines', 'Medicines'], ['/reports', 'Reports'], ['/settings', 'Settings'],
  ]
  return (
    <div className="shell">
      <aside className="sidebar no-print">
        <div className="brand">ClinicDesk</div>
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        <button className="link logout" onClick={() => { auth.clear(); nav('/login') }}>Log out</button>
      </aside>
      <main className="content" style={loc.pathname === '/opd' ? { maxWidth: 'none' } : {}}>{children}</main>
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
      <Route path="/print/receipt/:id" element={<RequireAuth><ReceiptPrint /></RequireAuth>} />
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
