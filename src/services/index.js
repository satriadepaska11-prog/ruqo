// SERVICE LAYER — REST API (Express + MySQL) lewat BASE_URL di config/apiConfig.js.
import { BASE_URL } from '../config/apiConfig'
export const getSession = () => JSON.parse(localStorage.getItem('ruqo_session') || 'null')
export const logout = () => localStorage.removeItem('ruqo_session')
export const homeOf = u => u.role === 'admin' ? '/admin' : u.role === 'owner' ? '/pemilik' : '/akun'
const call = async (path, method = 'GET', body) => {
  const s = getSession()
  const r = await fetch(BASE_URL + path, { method, headers: { 'Content-Type': 'application/json', ...(s ? { Authorization: 'Bearer ' + s.token } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (r.status === 401 && s) { logout(); location.href = '/login' }
  if (!r.ok) throw new Error(d.message || 'Permintaan gagal')
  return d
}
const start = async p => { localStorage.setItem('ruqo_session', JSON.stringify(await p)); return getSession() }
export const login = (email, password) => start(call('/auth/login', 'POST', { email, password }))
export const register = f => start(call('/auth/register', 'POST', f))
export const forgotPassword = email => call('/auth/forgot', 'POST', { email })
export const resetPassword = ({ email, code, password }) => call('/auth/reset', 'POST', { email, code, password })
export const approveReset = id => call(`/password-resets/${id}/approve`, 'POST')
export const rejectReset = id => call(`/password-resets/${id}/reject`, 'POST')
export const getAll = () => call('/all')
export const getProperties = () => call('/properties')
export const getPropertyById = id => call('/properties/' + id)
export const createProperty = d => call('/properties', 'POST', d)
export const updateProperty = (id, d) => call('/properties/' + id, 'PUT', d)
export const deleteProperty = id => call('/properties/' + id, 'DELETE')
export const createBooking = ({ property, form }) => call('/bookings', 'POST', { propertyId: property.id, form })
export const payTransaction = id => call(`/transactions/${id}/pay`, 'POST')
export const syncPayment = id => call(`/transactions/${id}/sync`, 'POST')
export const setPaymentStatus = (id, status) => call(`/transactions/${id}/status`, 'POST', { status })
export const sendMessage = (body, ownerId, extra = {}) => call('/messages', 'POST', { body, ownerId, ...extra })
export const getMessageImage = id => call(`/messages/${id}/image`)
