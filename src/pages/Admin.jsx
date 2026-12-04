import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Building2, Receipt, FileText, LogOut, MessageSquare, KeyRound } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getAll, logout, createProperty, updateProperty, deleteProperty, setPaymentStatus, approveReset, rejectReset } from '../services'
import Chat from '../components/Chat'
import { Badge, Img, Modal, Stat, Table, useData, useToast } from '../components/ui'
import { downloadCSV, fmtDate, rp } from '../utils/helpers'
export function AdminShell() {
  const nav = useNavigate(), l = ({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-gold text-navy font-medium' : 'text-slate-300 hover:bg-white/10'}`
  return <div className="flex min-h-screen"><aside className="no-print hidden w-56 shrink-0 flex-col bg-navy p-4 md:flex"><Link to="/" className="mb-6 text-xl font-bold text-white">RU<span className="text-gold">Q</span>O</Link>
    <nav className="space-y-1"><NavLink end to="/admin" className={l}><LayoutDashboard size={16} />Dashboard</NavLink><NavLink to="/admin/ruko" className={l}><Building2 size={16} />Data Ruko</NavLink><NavLink to="/admin/transaksi" className={l}><Receipt size={16} />Transaksi</NavLink><NavLink to="/admin/laporan" className={l}><FileText size={16} />Laporan</NavLink><NavLink to="/admin/pesan" className={l}><MessageSquare size={16} />Pesan</NavLink><NavLink to="/admin/reset" className={l}><KeyRound size={16} />Reset Password</NavLink></nav>
    <div className="mt-auto"><button onClick={() => { logout(); nav('/') }} className={l({ isActive: false }) + ' w-full'}><LogOut size={16} />Logout</button></div></aside>
    <div className="flex-1 bg-mist p-4 md:p-8"><div className="no-print mb-4 flex flex-wrap gap-2 md:hidden">{[['/admin', 'Dashboard'], ['/admin/ruko', 'Ruko'], ['/admin/transaksi', 'Transaksi'], ['/admin/laporan', 'Laporan'], ['/admin/pesan', 'Pesan'], ['/admin/reset', 'Reset']].map(([to, t]) => <NavLink key={to} end to={to} className="btn btn-line !px-2 !py-1 text-xs">{t}</NavLink>)}<button className="btn btn-line !px-2 !py-1 text-xs" onClick={() => { logout(); nav('/') }}>Logout</button></div><Outlet /></div></div>
}
const H = ({ children }) => <h1 className="mb-4 text-2xl font-semibold text-navy">{children}</h1>
const paidSum = d => d.payments.filter(p => p.status === 'PAID').reduce((a, p) => a + p.amount, 0)
export function Dashboard() {
  const [d] = useData(getAll); if (!d) return null
  const P = d.properties, c = s => P.filter(p => p.status === s).length, tn = id => d.tenants.find(t => t.id === id)?.name, pc = id => P.find(p => p.id === id)?.code
  const by = {}; d.payments.filter(p => p.status === 'PAID').forEach(p => { const m = (p.paidAt || p.createdAt).slice(0, 7); by[m] = (by[m] || 0) + p.amount })
  const monthly = Object.entries(by).sort().map(([m, v]) => ({ m, v })), pie = [['AVAILABLE', '#10b981'], ['RENTED', '#C9A24B'], ['MAINTENANCE', '#f43f5e']].map(([n, k]) => ({ n, k, v: c(n) }))
  const recent = [...d.transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const soon = d.contracts.filter(k => k.status === 'Aktif' && (new Date(k.end) - new Date()) / 864e5 < 90)
  return <div><H>Dashboard</H>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Total Ruko" value={P.length} /><Stat label="Ruko Tersedia" value={c('AVAILABLE')} /><Stat label="Ruko Disewa" value={c('RENTED')} /><Stat label="Maintenance" value={c('MAINTENANCE')} /><Stat label="Total Penyewa" value={d.tenants.length} /><Stat label="Total Transaksi" value={d.transactions.length} /><Stat label="Pendapatan" value={rp(paidSum(d))} /><Stat label="Reset password menunggu" value={(d.resets || []).length} /></div>
    {!!soon.length && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Kontrak mendekati berakhir: {soon.map(k => `${k.number} (${fmtDate(k.end)})`).join(', ')}</p>}
    <div className="mt-6 grid gap-4 lg:grid-cols-3"><div className="rounded-xl bg-white p-4 shadow-sm lg:col-span-2"><p className="mb-2 text-sm font-medium">Pendapatan bulanan</p><ResponsiveContainer height={220}><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="m" fontSize={11} /><YAxis fontSize={11} tickFormatter={v => v / 1e6 + ' jt'} /><Tooltip formatter={rp} /><Bar dataKey="v" fill="#0B1F3A" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
      <div className="rounded-xl bg-white p-4 shadow-sm"><p className="mb-2 text-sm font-medium">Status properti</p><ResponsiveContainer height={220}><PieChart><Pie data={pie} dataKey="v" nameKey="n" innerRadius={45} outerRadius={80}>{pie.map(x => <Cell key={x.n} fill={x.k} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></div>
    <h2 className="mb-2 mt-6 font-semibold text-navy">Transaksi terbaru</h2><Table rows={recent} cols={[{ h: 'No.', r: x => x.number }, { h: 'Penyewa', r: x => tn(x.tenantId) }, { h: 'Ruko', r: x => pc(x.propertyId) }, { h: 'Total', r: x => rp(x.total) }, { h: 'Status', r: x => <Badge s={x.status} /> }]} /></div>
}
const EMPTY = { name: '', address: '', location: '', landArea: '', buildingArea: '', floors: '', bathrooms: '', power: '', priceMonthly: '', facilities: '', description: '', status: 'AVAILABLE', photo: null, ownerId: '' }
export function Properties() {
  const [d, re] = useData(getAll), toast = useToast(), [m, setM] = useState(null), [del, setDel] = useState(null), [q, setQ] = useState(''), [st, setSt] = useState('')
  if (!d) return null
  const rows = d.properties.filter(p => (p.name + p.code + p.location).toLowerCase().includes(q.toLowerCase()) && (!st || p.status === st))
  const save = async e => {
    e.preventDefault(); try {
      const f = { ...m, facilities: Array.isArray(m.facilities) ? m.facilities : m.facilities.split(',').map(s => s.trim()).filter(Boolean) }; ['landArea', 'buildingArea', 'floors', 'bathrooms', 'power', 'priceMonthly'].forEach(k => f[k] = +f[k])
      if (f.id) { await updateProperty(f.id, f); toast('Properti berhasil diperbarui') } else { await createProperty(f); toast('Properti berhasil ditambahkan') }
      setM(null); re() } catch (x) { toast(x.message, 'err') } }
  const photo = e => { const r = new FileReader(); r.onload = () => setM({ ...m, photo: r.result }); r.readAsDataURL(e.target.files[0]) }
  const fld = [['name', 'Nama properti'], ['location', 'Lokasi'], ['address', 'Alamat'], ['landArea', 'Luas tanah (m²)', 'number'], ['buildingArea', 'Luas bangunan (m²)', 'number'], ['floors', 'Jumlah lantai', 'number'], ['bathrooms', 'Kamar mandi', 'number'], ['power', 'Daya listrik (VA)', 'number'], ['priceMonthly', 'Harga sewa /bulan', 'number'], ['facilities', 'Fasilitas (pisahkan koma)']]
  return <div><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><H>Data Ruko</H><button className="btn btn-gold" onClick={() => setM(EMPTY)}>+ Tambah Properti</button></div>
    <div className="mb-3 flex gap-2"><input className="inp max-w-xs" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} /><select className="inp max-w-[11rem]" value={st} onChange={e => setSt(e.target.value)}><option value="">Semua status</option><option>AVAILABLE</option><option>RENTED</option><option>MAINTENANCE</option></select></div>
    <Table rows={rows} cols={[{ h: 'Foto', r: p => <Img p={p} className="h-10 w-14 rounded" /> }, { h: 'Kode', r: p => p.code }, { h: 'Nama', r: p => p.name }, { h: 'Lokasi', r: p => p.location }, { h: 'Pemilik', r: p => (d.users || []).find(o => o.id === p.ownerId)?.name || '-' }, { h: 'Harga', r: p => rp(p.priceMonthly) }, { h: 'Status', r: p => <Badge s={p.status} /> },
      { h: 'Aksi', r: p => <span className="flex gap-1"><button className="btn btn-line !py-1" onClick={() => setM({ ...p, facilities: p.facilities.join(', ') })}>Edit</button><button className="btn btn-line !py-1 !text-rose-600" onClick={() => setDel(p)}>Hapus</button></span> }]} />
    {m && <Modal title={m.id ? 'Edit Properti' : 'Tambah Properti'} onClose={() => setM(null)}><form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
      {fld.map(([k, l, t]) => <label key={k} className={`text-sm ${['address', 'facilities'].includes(k) ? 'sm:col-span-2' : ''}`}>{l}<input required={k !== 'facilities'} type={t || 'text'} className="inp mt-1" value={m[k]} onChange={e => setM({ ...m, [k]: e.target.value })} /></label>)}
      <label className="text-sm sm:col-span-2">Deskripsi<textarea className="inp mt-1" value={m.description} onChange={e => setM({ ...m, description: e.target.value })} /></label>
      <label className="text-sm">Pemilik<select className="inp mt-1" value={m.ownerId || ''} onChange={e => setM({ ...m, ownerId: e.target.value })}><option value="">— tanpa pemilik —</option>{(d.users || []).filter(o => o.role === 'owner').map(o => <option key={o.id} value={o.id}>{o.name} ({o.email})</option>)}</select></label>
      <label className="text-sm">Status<select className="inp mt-1" value={m.status} onChange={e => setM({ ...m, status: e.target.value })}><option>AVAILABLE</option><option>RENTED</option><option>MAINTENANCE</option></select></label>
      <label className="text-sm sm:col-span-2">Foto (preview)<input type="file" accept="image/*" className="inp mt-1" onChange={photo} /></label>{m.photo && <img src={m.photo} className="h-24 rounded" alt="preview" />}
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn btn-line" onClick={() => setM(null)}>Batal</button><button className="btn">Simpan</button></div></form></Modal>}
    {del && <Modal title="Hapus properti?" onClose={() => setDel(null)}><p className="text-sm">{del.code} – {del.name} akan dihapus permanen.</p><div className="mt-4 flex justify-end gap-2"><button className="btn btn-line" onClick={() => setDel(null)}>Batal</button><button className="btn !bg-rose-600" onClick={async () => { try { await deleteProperty(del.id); toast('Properti berhasil dihapus'); setDel(null); re() } catch (x) { toast(x.message, 'err'); setDel(null) } }}>Hapus</button></div></Modal>}</div>
}
export function Messages() {
  const [d, re] = useData(getAll), [o, setO] = useState('')
  useEffect(() => { const i = setInterval(re, 5000); return () => clearInterval(i) }, [])
  if (!d) return null
  const all = d.messages || [], last = id => all.filter(m => m.ownerId === id).at(-1), owners = (d.users || []).filter(w => w.role === 'owner' || last(w.id)).sort((a, b) => (last(b.id)?.id || 0) - (last(a.id)?.id || 0)), cur = o || owners[0]?.id
  return <div><H>Pesan</H><div className="grid gap-4 md:grid-cols-3"><div className="space-y-2">{owners.map(w => <button key={w.id} onClick={() => setO(w.id)} className={`w-full rounded-lg border bg-white p-3 text-left text-sm ${cur === w.id ? 'border-gold' : 'border-slate-200'}`}><b>{w.name}</b> <span className="text-xs text-slate-400">{w.role === 'owner' ? 'Pemilik' : 'Penyewa'}</span><p className="truncate text-xs text-slate-500">{(() => { const m = last(w.id); return !m ? 'Belum ada pesan' : m.type === 'image' ? '[Foto] ' + (m.body || '') : m.type === 'location' ? '[Lokasi] ' + (m.body || '') : m.body })()}</p></button>)}{!owners.length && <p className="text-sm text-slate-500">Belum ada percakapan.</p>}</div>
    <div className="md:col-span-2">{cur && <Chat key={cur} messages={all.filter(m => m.ownerId === cur)} ownerId={cur} me="admin" onSent={re} />}</div></div></div>
}
export function Resets() {
  const [d, re] = useData(getAll), toast = useToast(), [code, setCode] = useState(null)
  useEffect(() => { const i = setInterval(re, 10000); return () => clearInterval(i) }, [])
  if (!d) return null
  const act = async (r, ok) => { try { if (ok) setCode({ ...r, code: (await approveReset(r.id)).code }); else { await rejectReset(r.id); toast('Permintaan ditolak') } re() } catch (x) { toast(x.message, 'err') } }
  return <div><H>Reset Password</H><p className="mb-3 text-sm text-slate-600">Verifikasi identitas pemohon (mis. lewat telepon atau WhatsApp) sebelum menyetujui. Kode berlaku 24 jam dan hanya sekali pakai.</p>
    <Table rows={d.resets || []} empty="Tidak ada permintaan reset." cols={[{ h: 'Nama', r: r => r.name }, { h: 'Email', r: r => r.email }, { h: 'Peran', r: r => r.role === 'owner' ? 'Pemilik' : 'Penyewa' }, { h: 'Diminta', r: r => r.createdAt.slice(0, 16) }, { h: 'Aksi', r: r => <span className="flex gap-1"><button className="btn !py-1" onClick={() => act(r, true)}>Setujui & buat kode</button><button className="btn btn-line !py-1" onClick={() => act(r, false)}>Tolak</button></span> }]} />
    {code && <Modal title="Kode reset" onClose={() => setCode(null)}><p className="text-sm">Berikan kode ini kepada {code.name} ({code.email}) lewat jalur yang sudah terverifikasi. Kode hanya ditampilkan sekali.</p><p className="my-4 rounded-lg bg-mist p-4 text-center text-2xl font-semibold tracking-widest text-navy">{code.code}</p><div className="flex justify-end"><button className="btn" onClick={() => setCode(null)}>Selesai</button></div></Modal>}</div>
}
export function Transactions() {
  const [d, re] = useData(getAll), toast = useToast(), [q, setQ] = useState(''), [st, setSt] = useState(''), [from, setFrom] = useState('')
  if (!d) return null
  const tn = id => d.tenants.find(t => t.id === id)?.name, pc = id => d.properties.find(p => p.id === id)?.code
  const rows = d.transactions.filter(x => (x.number + tn(x.tenantId) + pc(x.propertyId)).toLowerCase().includes(q.toLowerCase()) && (!st || x.status === st) && (!from || x.createdAt.slice(0, 10) >= from))
  const act = async (x, s) => { try { await setPaymentStatus(x.id, s); toast(s === 'PAID' ? 'Pembayaran diverifikasi' : 'Pembayaran ditolak'); re() } catch (e) { toast(e.message, 'err') } }
  return <div><H>Transaksi</H><div className="mb-3 flex flex-wrap gap-2"><input className="inp max-w-xs" placeholder="Cari transaksi…" value={q} onChange={e => setQ(e.target.value)} /><select className="inp max-w-[10rem]" value={st} onChange={e => setSt(e.target.value)}><option value="">Semua status</option><option>PENDING</option><option>PAID</option><option>FAILED</option></select><input type="date" className="inp max-w-[10rem]" value={from} onChange={e => setFrom(e.target.value)} /></div>
    <Table rows={rows} cols={[{ h: 'Transaksi', r: x => x.number }, { h: 'Invoice', r: x => x.invoiceNo }, { h: 'Penyewa', r: x => tn(x.tenantId) }, { h: 'Ruko', r: x => pc(x.propertyId) }, { h: 'Tanggal', r: x => fmtDate(x.createdAt) }, { h: 'Durasi', r: x => d.rentals.find(r => r.id === x.rentalId)?.months + ' bln' }, { h: 'Total', r: x => rp(x.total) }, { h: 'Metode', r: x => d.payments.find(p => p.transactionId === x.id)?.method || '-' }, { h: 'Status', r: x => <Badge s={x.status} /> },
      { h: 'Aksi', r: x => <span className="flex gap-1">{x.status === 'PENDING' && <><button className="btn !py-1" onClick={() => act(x, 'PAID')}>Verifikasi</button><button className="btn btn-line !py-1" onClick={() => act(x, 'FAILED')}>Tolak</button></>}<Link className="btn btn-line !py-1" to={'/invoice/' + x.id}>Invoice</Link></span> }]} /></div>
}
export function Reports() {
  const [d] = useData(getAll), [type, setType] = useState('transaksi'), [from, setFrom] = useState(''), [to, setTo] = useState(''), [st, setSt] = useState('')
  if (!d) return null
  const tn = id => d.tenants.find(t => t.id === id)?.name, pr = id => d.properties.find(p => p.id === id), pay = id => d.payments.find(p => p.transactionId === id)
  const tx = d.transactions.filter(x => (!from || x.createdAt.slice(0, 10) >= from) && (!to || x.createdAt.slice(0, 10) <= to) && (!st || x.status === st))
  const rows = type === 'ketersediaan' ? d.properties.filter(p => !st || p.status === st).map(p => ({ Kode: p.code, Nama: p.name, Lokasi: p.location, Harga: p.priceMonthly, Status: p.status }))
    : (type === 'pendapatan' ? tx.filter(x => x.status === 'PAID') : tx).map(x => ({ Transaksi: x.number, Tanggal: x.createdAt.slice(0, 10), Penyewa: tn(x.tenantId), Ruko: pr(x.propertyId)?.code, Metode: pay(x.id)?.method || '-', Total: x.total, Dibayar: pay(x.id)?.status === 'PAID' ? pay(x.id).amount : 0, Status: x.status }))
  const sum = tx.filter(x => x.status === 'PAID').reduce((a, x) => a + (pay(x.id)?.amount || 0), 0), keys = rows[0] ? Object.keys(rows[0]) : []
  return <div><H>Laporan</H><div className="no-print mb-3 flex flex-wrap gap-2"><select className="inp max-w-[12rem]" value={type} onChange={e => setType(e.target.value)}><option value="transaksi">Laporan transaksi</option><option value="pendapatan">Laporan pendapatan</option><option value="ketersediaan">Ketersediaan ruko</option></select><input type="date" className="inp max-w-[10rem]" value={from} onChange={e => setFrom(e.target.value)} /><input type="date" className="inp max-w-[10rem]" value={to} onChange={e => setTo(e.target.value)} /><select className="inp max-w-[10rem]" value={st} onChange={e => setSt(e.target.value)}><option value="">Semua status</option><option>PAID</option><option>PENDING</option><option>FAILED</option><option>AVAILABLE</option><option>RENTED</option><option>MAINTENANCE</option></select></div>
    <div className="mb-4 grid grid-cols-3 gap-3"><Stat label="Total pendapatan" value={rp(sum)} /><Stat label="Total transaksi" value={tx.length} /><Stat label="Ruko disewa" value={d.properties.filter(p => p.status === 'RENTED').length} /></div>
    <div className="no-print mb-3 flex gap-2"><button className="btn" onClick={() => window.print()}>Export PDF</button><button className="btn btn-gold" onClick={() => downloadCSV(rows, `ruqo-${type}.csv`)}>Export Excel (CSV)</button><button className="btn btn-line" onClick={() => window.print()}>Print Laporan</button></div>
    <Table rows={rows} cols={keys.map(k => ({ h: k, r: r => ['Total', 'Dibayar', 'Harga'].includes(k) ? rp(r[k]) : r[k] }))} /></div>
}
