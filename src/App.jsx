import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { getSession, homeOf } from './services'
import Owner from './pages/Owner'
import { Layout, Home, PropertyList, PropertyDetail, Login, ForgotPassword } from './pages/Public'
import { Booking, Payment, Invoice, Account } from './pages/Tenant'
import { AdminShell, Dashboard, Properties, Transactions, Reports, Messages, Resets } from './pages/Admin'
const Guard = ({ role, children }) => {
  const u = getSession(), loc = useLocation()
  if (!u) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (role && u.role !== role) return <Navigate to={homeOf(u)} replace />
  return children
}
export default function App() {
  return <Routes>
    <Route element={<Layout />}>
      <Route path="/" element={<Home />} /><Route path="/ruko" element={<PropertyList />} /><Route path="/ruko/:id" element={<PropertyDetail />} />
      <Route path="/sewa/:id" element={<Guard role="tenant"><Booking /></Guard>} /><Route path="/bayar/:id" element={<Guard role="tenant"><Payment /></Guard>} />
      <Route path="/pemilik" element={<Guard role="owner"><Owner /></Guard>} /><Route path="/akun" element={<Guard role="tenant"><Account /></Guard>} />
    </Route>
    <Route path="/login" element={<Login />} /><Route path="/lupa-password" element={<ForgotPassword />} />
    <Route path="/invoice/:id" element={<Guard><Invoice /></Guard>} />
    <Route path="/admin" element={<Guard role="admin"><AdminShell /></Guard>}>
      <Route index element={<Dashboard />} /><Route path="ruko" element={<Properties />} /><Route path="transaksi" element={<Transactions />} /><Route path="laporan" element={<Reports />} /><Route path="pesan" element={<Messages />} /><Route path="reset" element={<Resets />} />
    </Route>
    <Route path="*" element={<Navigate to="/" />} />
  </Routes>
}
