import 'dotenv/config'
import crypto from 'crypto'
import express from 'express'
import cors from 'cors'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
const e = process.env, SECRET = e.JWT_SECRET
if (!SECRET || SECRET.length < 16) throw new Error('Set JWT_SECRET (min 16 karakter) di server/.env')
const db = mysql.createPool({ host: e.DB_HOST || 'localhost', user: e.DB_USER || 'root', password: e.DB_PASSWORD || '', port: +(e.DB_PORT || 3306), ssl: e.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined, database: e.DB_NAME || 'ruqo', dateStrings: true, connectionLimit: 10 })
const app = express(); app.use(cors({ origin: e.CORS_ORIGIN || 'http://localhost:5173' })); app.use(express.json({ limit: '8mb' }))
const q = async (sql, p = []) => (await db.query(sql, p))[0]
const uid = p => p + '-' + crypto.randomUUID().slice(0, 8)
const err = (status, message) => Object.assign(new Error(message), { status })
const wrap = f => async (req, res) => { try { res.json(await f(req)) } catch (x) { if (!x.status) console.error(x); res.status(x.status || 500).json({ message: x.status ? x.message : 'Terjadi kesalahan pada server' }) } }
const tx = async fn => { const c = await db.getConnection(); try { await c.beginTransaction(); const r = await fn(c); await c.commit(); return r } catch (x) { await c.rollback(); throw x } finally { c.release() } }
const need = (...roles) => (req, res, next) => req.user && (!roles.length || roles.includes(req.user.role)) ? next() : res.status(req.user ? 403 : 401).json({ message: req.user ? 'Akses ditolak' : 'Silakan login' })
app.use('/api', (req, _, next) => { try { req.user = jwt.verify((req.headers.authorization || '').slice(7), SECRET) } catch { } next() })
// Migrasi ringan saat server menyala (aman diulang): kolom jenis & data pada tabel messages
async function migrate() {
  const have = (await q("SELECT column_name c FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='messages'")).map(r => String(r.c).toLowerCase())
  if (!have.includes('type')) await q("ALTER TABLE messages ADD COLUMN `type` ENUM('text','image','location') NOT NULL DEFAULT 'text'")
  if (!have.includes('data')) await q('ALTER TABLE messages ADD COLUMN `data` LONGTEXT NULL')
}
await migrate().catch(x => console.error('migrate dilewati:', x.message))
// Daftar pesan: isi gambar tidak ikut dikirim (diambil terpisah lewat /api/messages/:id/image)
const MSG = "SELECT id,ownerId,senderId,senderRole,body,`type`,IF(`type`='image',NULL,`data`) AS `data`,createdAt FROM messages"
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10) }
const fix = p => ({ ...p, facilities: typeof p.facilities === 'string' ? JSON.parse(p.facilities) : p.facilities || [] })
const session = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, token: jwt.sign({ id: u.id, name: u.name, email: u.email, role: u.role }, SECRET, { expiresIn: '7d' }) })
// ---- Auth
app.post('/api/auth/login', wrap(async req => {
  const [u] = await q('SELECT * FROM users WHERE email=?', [String(req.body.email || '').toLowerCase()])
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password))) throw err(401, 'Email atau password salah')
  return session(u) }))
app.post('/api/auth/register', wrap(async req => {
  const { name, email, password } = req.body, role = req.body.role === 'owner' ? 'owner' : 'tenant'
  if (!name?.trim() || !/\S+@\S+\.\S+/.test(email || '') || String(password || '').length < 8) throw err(400, 'Nama, email valid, dan password minimal 8 karakter wajib diisi')
  const u = { id: uid('user'), name: name.trim(), email: email.toLowerCase(), password: await bcrypt.hash(password, 10), role }
  try { await q('INSERT INTO users SET ?', [u]) } catch (x) { throw x.code === 'ER_DUP_ENTRY' ? err(409, 'Email sudah terdaftar') : x }
  return session(u) }))
// Lupa password tanpa email: permintaan masuk ke admin, admin memberi kode sekali pakai setelah verifikasi identitas
app.post('/api/auth/forgot', wrap(async req => {
  const [u] = await q("SELECT id FROM users WHERE email=? AND role<>'admin'", [String(req.body.email || '').toLowerCase()])
  if (u) { const [p] = await q("SELECT id FROM password_resets WHERE userId=? AND status='PENDING'", [u.id]); if (!p) await q('INSERT INTO password_resets SET ?', [{ id: uid('rst'), userId: u.id, status: 'PENDING' }]) }
  return { message: 'Jika akun terdaftar, permintaan reset sudah dikirim ke admin. Admin akan memverifikasi identitas Anda lalu memberi kode reset.' } }))
app.post('/api/auth/reset', wrap(async req => {
  const { email, code, password } = req.body
  if (String(password || '').length < 8) throw err(400, 'Password minimal 8 karakter')
  const [r] = await q("SELECT r.* FROM password_resets r JOIN users u ON u.id=r.userId WHERE u.email=? AND r.status='APPROVED' AND r.expiresAt>NOW() ORDER BY r.createdAt DESC LIMIT 1", [String(email || '').toLowerCase()])
  if (!r) throw err(400, 'Kode tidak valid atau sudah kedaluwarsa')
  if (!(await bcrypt.compare(String(code || '').trim().toUpperCase(), r.codeHash))) {
    await q('UPDATE password_resets SET attempts=attempts+1 WHERE id=?', [r.id]); await q("UPDATE password_resets SET status='REJECTED' WHERE id=? AND attempts>=5", [r.id])
    throw err(400, 'Kode tidak valid atau sudah kedaluwarsa') }
  await q('UPDATE users SET password=? WHERE id=?', [await bcrypt.hash(password, 10), r.userId]); await q("UPDATE password_resets SET status='DONE',handledAt=NOW() WHERE id=?", [r.id]); return { ok: true } }))
app.post('/api/password-resets/:id/approve', need('admin'), wrap(async req => {
  const code = crypto.randomBytes(4).toString('hex').toUpperCase()
  const r = await q("UPDATE password_resets SET status='APPROVED',codeHash=?,expiresAt=DATE_ADD(NOW(),INTERVAL 24 HOUR),handledAt=NOW() WHERE id=? AND status='PENDING'", [await bcrypt.hash(code, 10), req.params.id])
  if (!r.affectedRows) throw err(404, 'Permintaan tidak ditemukan atau sudah diproses'); return { code } }))
app.post('/api/password-resets/:id/reject', need('admin'), wrap(async req => { await q("UPDATE password_resets SET status='REJECTED',handledAt=NOW() WHERE id=? AND status='PENDING'", [req.params.id]); return { ok: true } }))
// ---- Properties
const F = ['name', 'address', 'location', 'landArea', 'buildingArea', 'floors', 'bathrooms', 'power', 'priceMonthly', 'status', 'description', 'photo', 'ownerId']
const cols = b => { const o = {}; F.forEach(k => { if (b[k] !== undefined) o[k] = b[k] === '' ? null : b[k] }); if (b.facilities) o.facilities = JSON.stringify(b.facilities); return o }
app.get('/api/properties', wrap(async () => (await q('SELECT * FROM properties ORDER BY createdAt DESC')).map(fix)))
app.get('/api/properties/:id', wrap(async req => { const [p] = await q('SELECT * FROM properties WHERE id=?', [req.params.id]); if (!p) throw err(404, 'Ruko tidak ditemukan'); return fix(p) }))
app.post('/api/properties', need('admin'), wrap(async req => {
  const [{ m }] = await q("SELECT COALESCE(MAX(CAST(SUBSTRING(code,4) AS UNSIGNED)),0) m FROM properties"), code = 'RKO' + String(Number(m) + 1).padStart(3, '0')
  const r = { id: 'prop-' + code, code, ...cols(req.body) }; await q('INSERT INTO properties SET ?', [r]); return fix((await q('SELECT * FROM properties WHERE id=?', [r.id]))[0]) }))
app.put('/api/properties/:id', need('admin'), wrap(async req => { await q('UPDATE properties SET ? WHERE id=?', [cols(req.body), req.params.id]); return fix((await q('SELECT * FROM properties WHERE id=?', [req.params.id]))[0]) }))
app.delete('/api/properties/:id', need('admin'), wrap(async req => {
  try { await q('DELETE FROM properties WHERE id=?', [req.params.id]) } catch (x) { throw String(x.code).startsWith('ER_ROW_IS_REFERENCED') ? err(409, 'Ruko punya riwayat penyewaan. Ubah status menjadi MAINTENANCE saja.') : x }
  return { ok: true } }))
// ---- Data terfilter sesuai peran
app.get('/api/all', wrap(async req => {
  const u = req.user, P = (await q('SELECT * FROM properties ORDER BY createdAt DESC')).map(fix)
  if (!u) return { properties: P, tenants: await q('SELECT id FROM tenants'), rentals: [], transactions: [], payments: [], contracts: [] }
  const by = u.role === 'owner' ? ['propertyId IN (SELECT id FROM properties WHERE ownerId=?)', u.id] : u.role === 'tenant' ? ['tenantId IN (SELECT id FROM tenants WHERE userId=?)', u.id] : ['1=1'], a = by.slice(1)
  const sel = t => q(`SELECT * FROM ${t} WHERE ${by[0]}`, a)
  const out = { properties: u.role === 'owner' ? P.filter(p => p.ownerId === u.id) : P, rentals: await sel('rentals'), transactions: await sel('transactions'), contracts: await sel('contracts'),
    payments: await q(`SELECT * FROM payments WHERE transactionId IN (SELECT id FROM transactions WHERE ${by[0]})`, a),
    tenants: u.role === 'admin' ? await q('SELECT * FROM tenants') : u.role === 'tenant' ? await q('SELECT * FROM tenants WHERE userId=?', [u.id]) : await q(`SELECT id,name,phone,email FROM tenants WHERE id IN (SELECT tenantId FROM rentals WHERE ${by[0]})`, a) }
  if (u.role === 'admin') { out.users = await q("SELECT id,name,email,role FROM users WHERE role IN ('owner','tenant')"); out.messages = await q(MSG + ' ORDER BY id'); out.resets = await q("SELECT r.id,r.createdAt,u.name,u.email,u.role FROM password_resets r JOIN users u ON u.id=r.userId WHERE r.status='PENDING' ORDER BY r.createdAt") }
  else out.messages = await q(MSG + ' WHERE ownerId=? ORDER BY id', [u.id])
  return out }))
// ---- Pemesanan (total dihitung server, bukan dari klien)
app.post('/api/bookings', need('tenant'), wrap(async req => {
  const { propertyId, form: f = {} } = req.body, d = +f.duration
  if (!f.name?.trim() || !/^\d{16}$/.test(f.nik) || !/^08\d{8,11}$/.test(f.phone) || !/\S+@\S+\.\S+/.test(f.email) || !f.address?.trim() || !(d >= 1) || !['bulan', 'tahun'].includes(f.unit) || !/^\d{4}-\d{2}-\d{2}$/.test(f.start) || f.start < new Date().toISOString().slice(0, 10)) throw err(400, 'Data pemesanan tidak valid')
  return tx(async c => {
    const [[p]] = await c.query('SELECT * FROM properties WHERE id=? FOR UPDATE', [propertyId])
    if (!p) throw err(404, 'Ruko tidak ditemukan'); if (p.status !== 'AVAILABLE') throw err(409, 'Ruko tidak tersedia untuk disewa')
    const months = f.unit === 'tahun' ? d * 12 : d, total = f.unit === 'tahun' ? p.priceMonthly * 11 * d : p.priceMonthly * months, dp = Math.round(total * .3), end = addMonths(f.start, months)
    const [clash] = await c.query("SELECT 1 FROM rentals WHERE propertyId=? AND status IN ('PENDING','ACTIVE') AND ?<`end` AND `start`<?", [p.id, f.start, end])
    if (clash.length) throw err(409, 'Periode sewa bertabrakan dengan penyewaan lain pada ruko ini.')
    const td = { name: f.name.trim(), nik: f.nik, phone: f.phone, email: f.email, address: f.address.trim() }
    let [[t]] = await c.query('SELECT id FROM tenants WHERE userId=?', [req.user.id])
    if (t) await c.query('UPDATE tenants SET ? WHERE id=?', [td, t.id]); else { t = { id: uid('ten') }; await c.query('INSERT INTO tenants SET ?', [{ id: t.id, userId: req.user.id, ...td }]) }
    const next = async (tb, col) => (await c.query(`SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(${col},'-',-1) AS UNSIGNED)),0)+1 n FROM ${tb} FOR UPDATE`))[0][0].n
    const yr = new Date().getFullYear(), pad = n => String(n).padStart(4, '0'), nt = await next('transactions', 'number'), nc = await next('contracts', 'number'), base = { propertyId: p.id, tenantId: t.id }, rid = uid('ren'), xid = uid('trx')
    await c.query('INSERT INTO rentals SET ?', [{ id: rid, ...base, start: f.start, end, months, unit: f.unit, total, dp, status: 'PENDING', note: f.note || '' }])
    await c.query('INSERT INTO contracts SET ?', [{ id: uid('con'), number: `KTR-${yr}-${pad(nc)}`, rentalId: rid, ...base, start: f.start, end, months, value: total, status: 'Draft' }])
    await c.query('INSERT INTO transactions SET ?', [{ id: xid, number: `TRX-${yr}-${pad(nt)}`, invoiceNo: `INV-${yr}-${pad(nt)}`, rentalId: rid, ...base, total, status: 'PENDING', paymentStatus: 'PENDING' }])
    await c.query('INSERT INTO payments SET ?', [{ id: uid('pay'), transactionId: xid, amount: dp, status: 'PENDING' }])
    return (await c.query('SELECT * FROM transactions WHERE id=?', [xid]))[0][0] }) }))
// Ubah status pembayaran & sinkronkan penyewaan, kontrak, properti (dipakai admin, webhook, dan sync Midtrans)
const applyStatus = (trxId, s, method, fallback) => tx(async c => {
  const [[x]] = await c.query('SELECT * FROM transactions WHERE id=? FOR UPDATE', [trxId]); if (!x) throw err(404, 'Transaksi tidak ditemukan')
  const [[pay]] = await c.query('SELECT * FROM payments WHERE transactionId=?', [x.id])
  if (x.status !== 'PENDING') throw err(409, 'Transaksi sudah diproses')
  const m = method || pay.method || (s === 'PAID' ? fallback : null); if (s === 'PAID' && !m) throw err(400, 'Metode pembayaran belum tercatat')
  await c.query('UPDATE payments SET status=?,method=?,paidAt=? WHERE id=?', [s, m, s === 'PAID' ? new Date() : null, pay.id])
  await c.query('UPDATE transactions SET status=?,paymentStatus=? WHERE id=?', [s, s, x.id])
  await c.query('UPDATE rentals SET status=? WHERE id=?', [s === 'PAID' ? 'ACTIVE' : 'CANCELLED', x.rentalId])
  await c.query('UPDATE contracts SET status=? WHERE rentalId=?', [s === 'PAID' ? 'Aktif' : 'Dibatalkan', x.rentalId])
  if (s === 'PAID') await c.query("UPDATE properties SET status='RENTED' WHERE id=?", [x.propertyId])
  return { ok: true } })
app.post('/api/transactions/:id/status', need('admin'), wrap(async req => {
  if (!['PAID', 'FAILED'].includes(req.body.status)) throw err(400, 'Status tidak valid')
  return applyStatus(req.params.id, req.body.status, undefined, 'manual') }))
// ---- Midtrans Snap
const MT = { key: e.MIDTRANS_SERVER_KEY, prod: e.MIDTRANS_IS_PRODUCTION === 'true' }
const mtAuth = () => { if (!MT.key) throw err(503, 'Payment gateway belum dikonfigurasi di server/.env'); return 'Basic ' + Buffer.from(MT.key + ':').toString('base64') }
const mapStatus = (s, fraud) => s === 'settlement' || (s === 'capture' && fraud === 'accept') ? 'PAID' : ['deny', 'cancel', 'expire', 'failure'].includes(s) ? 'FAILED' : null
app.post('/api/transactions/:id/pay', need('tenant'), wrap(async req => {
  const [r] = await q('SELECT x.number,x.status,p.id pid,p.amount,t.name,t.email,t.phone FROM transactions x JOIN payments p ON p.transactionId=x.id JOIN tenants t ON t.id=x.tenantId WHERE x.id=? AND t.userId=?', [req.params.id, req.user.id])
  if (!r) throw err(404, 'Transaksi tidak ditemukan'); if (r.status !== 'PENDING') throw err(409, 'Transaksi sudah diproses')
  const orderId = `${r.number}_${Date.now()}`, amount = Number(r.amount)
  const res = await fetch(`${MT.prod ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com'}/snap/v1/transactions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: mtAuth() },
    body: JSON.stringify({ transaction_details: { order_id: orderId, gross_amount: amount }, customer_details: { first_name: r.name, email: r.email, phone: r.phone }, item_details: [{ id: r.number, price: amount, quantity: 1, name: 'DP sewa ruko ' + r.number }], callbacks: { finish: (e.CLIENT_URL || e.CORS_ORIGIN || 'http://localhost:5173') + '/akun' } }) })
  const d = await res.json(); if (!res.ok) { console.error('Midtrans:', d); throw err(502, 'Gagal membuat pembayaran di Midtrans. Periksa MIDTRANS_SERVER_KEY.') }
  await q('UPDATE payments SET orderId=? WHERE id=?', [orderId, r.pid]); return { redirect_url: d.redirect_url } }))
// Webhook Midtrans (isi Payment Notification URL di dashboard saat production)
app.post('/api/midtrans/notification', wrap(async req => {
  const n = req.body, sig = crypto.createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${MT.key || ''}`).digest('hex')
  if (!MT.key || sig !== n.signature_key) throw err(403, 'Signature tidak valid')
  const [r] = await q('SELECT transactionId,amount FROM payments WHERE orderId=?', [n.order_id]); if (!r) return { ok: true }
  const s = mapStatus(n.transaction_status, n.fraud_status)
  if (s === 'PAID' && Number(n.gross_amount) !== Number(r.amount)) throw err(400, 'Nominal tidak cocok')
  if (s) try { await applyStatus(r.transactionId, s, n.payment_type) } catch (x) { if (x.status !== 409) throw x }
  return { ok: true } }))
// Cek status ke Midtrans (dipanggil saat penyewa kembali dari halaman bayar; tidak perlu tunnel di localhost)
app.post('/api/transactions/:id/sync', need('tenant', 'admin'), wrap(async req => {
  const [r] = await q("SELECT x.status,p.orderId,p.amount FROM transactions x JOIN payments p ON p.transactionId=x.id JOIN tenants t ON t.id=x.tenantId WHERE x.id=? AND (?='admin' OR t.userId=?)", [req.params.id, req.user.role, req.user.id])
  if (!r || r.status !== 'PENDING' || !r.orderId) return { changed: false }
  const res = await fetch(`${MT.prod ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'}/v2/${encodeURIComponent(r.orderId)}/status`, { headers: { Accept: 'application/json', Authorization: mtAuth() } }), d = await res.json()
  const s = mapStatus(d.transaction_status, d.fraud_status); if (!s || (s === 'PAID' && Number(d.gross_amount) !== Number(r.amount))) return { changed: false }
  try { await applyStatus(req.params.id, s, d.payment_type) } catch (x) { if (x.status !== 409) throw x }
  return { changed: true } }))
// ---- Pesan pengguna (pemilik/penyewa) <-> admin. messages.ownerId = id pemilik percakapan
app.post('/api/messages', need('admin', 'owner', 'tenant'), wrap(async req => {
  const type = req.body.type || 'text', data = req.body.data, body = String(req.body.body || '').trim().slice(0, 2000)
  if (!['text', 'image', 'location'].includes(type)) throw err(400, 'Jenis pesan tidak valid')
  let stored = null
  if (type === 'text' && !body) throw err(400, 'Pesan kosong')
  if (type === 'image') {
    if (typeof data !== 'string' || data.length > 2000000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data)) throw err(400, 'Gambar tidak valid atau terlalu besar (maks. sekitar 1,5 MB)')
    stored = data }
  if (type === 'location') {
    if (typeof data?.lat !== 'number' || typeof data?.lng !== 'number' || !(Math.abs(data.lat) <= 90) || !(Math.abs(data.lng) <= 180)) throw err(400, 'Lokasi tidak valid')
    stored = JSON.stringify({ lat: data.lat, lng: data.lng }) }
  const ownerId = req.user.role === 'admin' ? req.body.ownerId : req.user.id
  const [o] = await q("SELECT id FROM users WHERE id=? AND role IN ('owner','tenant')", [ownerId]); if (!o) throw err(404, 'Pengguna tidak ditemukan')
  await q('INSERT INTO messages SET ?', [{ ownerId, senderId: req.user.id, senderRole: req.user.role, body, type, data: stored }]); return { ok: true } }))
app.get('/api/messages/:id/image', need('admin', 'owner', 'tenant'), wrap(async req => {
  const [m] = await q("SELECT ownerId,`data` FROM messages WHERE id=? AND `type`='image'", [req.params.id])
  if (!m || (req.user.role !== 'admin' && m.ownerId !== req.user.id)) throw err(404, 'Gambar tidak ditemukan')
  return { data: m.data } }))
app.listen(e.PORT || 3000, () => console.log('RUQO API berjalan di port', e.PORT || 3000))
