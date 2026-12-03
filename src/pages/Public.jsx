import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { Search, ShieldCheck, Wallet, MapPin } from 'lucide-react'
import { getAll, getProperties, getPropertyById, getSession, login, logout, register, homeOf, forgotPassword, resetPassword, sendMessage } from '../services'
import { Img, Badge, Modal, PropertyCard, Stat, useData, useToast } from '../components/ui'
import { rp } from '../utils/helpers'
export function Layout() {
  const u = getSession(), nav = useNavigate(), l = 'text-sm text-slate-600 hover:text-navy'
  return <div className="min-h-screen">
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
      <Link to="/" className="text-xl font-bold tracking-wide text-navy">RU<span className="text-gold">Q</span>O</Link>
      <nav className="hidden gap-6 md:flex"><NavLink to="/" className={l}>Beranda</NavLink><NavLink to="/ruko" className={l}>Daftar Ruko</NavLink><a href="/#cara" className={l}>Cara Sewa</a><a href="/#tentang" className={l}>Tentang Kami</a></nav>
      <div className="flex items-center gap-2">
        {u ? <><Link className="btn btn-line" to={homeOf(u)}>{u.name}</Link><button className="btn btn-line" onClick={() => { logout(); nav('/') }}>Logout</button></> : <Link className="btn btn-line" to="/login">Login</Link>}
        <Link to="/ruko" className="btn btn-gold hidden sm:inline-flex">Cari Ruko</Link></div></div></header>
    <Outlet />
    <footer className="no-print mt-20 bg-navy py-10 text-sm text-slate-300"><div className="mx-auto max-w-6xl px-4"><p className="text-lg font-semibold text-white">RUQO</p><p>Find Your Space, Grow Your Business.</p><p className="mt-4 text-xs text-slate-400">© 2026 RUQO – Ruko Rental Management System. Seluruh hak cipta dilindungi.</p></div></footer></div>
}
export function Home() {
  const nav = useNavigate(), [q, setQ] = useState({ q: '', max: '', area: '' }), [d] = useData(getAll)
  const go = e => { e.preventDefault(); nav('/ruko?' + new URLSearchParams(Object.fromEntries(Object.entries(q).filter(([, v]) => v)))) }
  const P = d?.properties || [], c = s => P.filter(p => p.status === s).length
  return <main>
    <section className="bg-mist"><div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
      <div><h1 className="text-3xl font-semibold leading-tight text-navy md:text-4xl">Temukan Ruang Usaha Strategis untuk Masa Depan Bisnis Anda.</h1>
        <p className="mt-4 max-w-md text-slate-600">Temukan berbagai pilihan ruko dengan lokasi strategis, harga kompetitif, dan fasilitas yang mendukung perkembangan bisnis Anda.</p>
        <form onSubmit={go} className="mt-6 grid gap-2 rounded-xl bg-white p-3 shadow-sm sm:grid-cols-2">
          <input className="inp sm:col-span-2" placeholder="Lokasi, mis. BSD City" value={q.q} onChange={e => setQ({ ...q, q: e.target.value })} />
          <select className="inp" value={q.max} onChange={e => setQ({ ...q, max: e.target.value })}><option value="">Harga maks.</option>{[10, 15, 20, 25].map(x => <option key={x} value={x * 1e6}>{rp(x * 1e6)}</option>)}</select>
          <select className="inp" value={q.area} onChange={e => setQ({ ...q, area: e.target.value })}><option value="">Luas bangunan min.</option>{[100, 150, 200].map(x => <option key={x} value={x}>{x} m²</option>)}</select>
          <button className="btn btn-gold justify-center sm:col-span-2"><Search size={16} />Cari Sekarang</button></form></div>
      {P[0] && <Img p={P[0]} className="h-80 w-full rounded-2xl shadow-lg" />}</div></section>
    <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-10 md:grid-cols-4"><Stat label="Total Properti" value={P.length} /><Stat label="Properti Tersedia" value={c('AVAILABLE')} /><Stat label="Properti Disewa" value={c('RENTED')} /><Stat label="Total Penyewa" value={d?.tenants.length ?? 0} /></section>
    <section className="mx-auto max-w-6xl px-4"><h2 className="mb-4 text-xl font-semibold text-navy">Ruko Pilihan</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{P.filter(p => p.status === 'AVAILABLE').slice(0, 3).map(p => <PropertyCard key={p.id} p={p} />)}</div></section>
    <section id="tentang" className="mx-auto mt-16 max-w-6xl px-4"><h2 className="mb-4 text-xl font-semibold text-navy">Mengapa Memilih RUQO?</h2><div className="grid gap-4 md:grid-cols-3">
      {[[MapPin, 'Lokasi strategis', 'Ruko di kawasan komersial ramai Tangerang Selatan dan sekitarnya.'], [Wallet, 'Harga transparan', 'Total sewa, DP, dan sisa pembayaran dihitung otomatis sebelum Anda memesan.'], [ShieldCheck, 'Kontrak jelas', 'Setiap penyewaan tercatat lengkap dengan invoice dan kontrak.']].map(([I, t, s]) => <div key={t} className="rounded-xl border border-slate-200 p-5"><I className="text-gold" /><h3 className="mt-2 font-semibold text-navy">{t}</h3><p className="mt-1 text-sm text-slate-600">{s}</p></div>)}</div></section>
    <section id="cara" className="mx-auto mt-16 max-w-6xl px-4"><h2 className="mb-4 text-xl font-semibold text-navy">Cara Menyewa Ruko</h2><ol className="grid gap-3 md:grid-cols-4">{['Cari dan pilih ruko', 'Login dan isi data penyewaan', 'Bayar lewat Midtrans (VA, QRIS, e-wallet)', 'Unduh invoice dan mulai usaha'].map((s, i) => <li key={s} className="rounded-xl bg-mist p-4 text-sm"><b className="text-gold">{i + 1}.</b> {s}</li>)}</ol></section>
    <section className="mx-auto mt-16 grid max-w-6xl gap-4 px-4 md:grid-cols-2">{[['Budi S.', 'Proses sewa cepat, hitungan biayanya jelas sejak awal.'], ['Siti R.', 'Ruko di Alam Sutera sesuai deskripsi, kontraknya rapi.']].map(([n, t]) => <blockquote key={n} className="rounded-xl border border-slate-200 p-5 text-sm"><p className="text-slate-700">“{t}”</p><footer className="mt-2 font-medium text-navy">{n}</footer></blockquote>)}</section></main>
}
export function PropertyList() {
  const [sp] = useSearchParams(), [d] = useData(getProperties)
  const [f, setF] = useState({ q: sp.get('q') || '', min: '', max: sp.get('max') || '', area: sp.get('area') || '', floors: '', status: '', sort: 'new' })
  const set = k => e => setF({ ...f, [k]: e.target.value })
  let r = (d || []).filter(p => (!f.q || (p.location + p.name + p.address).toLowerCase().includes(f.q.toLowerCase())) && (!f.min || p.priceMonthly >= f.min) && (!f.max || p.priceMonthly <= f.max) && (!f.area || p.buildingArea >= f.area) && (!f.floors || p.floors >= f.floors) && (!f.status || p.status === f.status))
  r = [...r].sort({ low: (a, b) => a.priceMonthly - b.priceMonthly, high: (a, b) => b.priceMonthly - a.priceMonthly, new: (a, b) => b.createdAt.localeCompare(a.createdAt), area: (a, b) => b.buildingArea - a.buildingArea }[f.sort])
  return <main className="mx-auto max-w-6xl px-4 py-8"><h1 className="text-2xl font-semibold text-navy">Daftar Ruko</h1>
    <div className="my-5 grid gap-2 rounded-xl bg-mist p-3 sm:grid-cols-4">
      <input className="inp" placeholder="Lokasi / nama" value={f.q} onChange={set('q')} /><input className="inp" type="number" placeholder="Harga min." value={f.min} onChange={set('min')} /><input className="inp" type="number" placeholder="Harga maks." value={f.max} onChange={set('max')} />
      <input className="inp" type="number" placeholder="Luas bangunan min. (m²)" value={f.area} onChange={set('area')} /><input className="inp" type="number" placeholder="Lantai min." value={f.floors} onChange={set('floors')} />
      <select className="inp" value={f.status} onChange={set('status')}><option value="">Semua status</option><option>AVAILABLE</option><option>RENTED</option><option>MAINTENANCE</option></select>
      <select className="inp sm:col-span-2" value={f.sort} onChange={set('sort')}><option value="new">Terbaru</option><option value="low">Harga termurah</option><option value="high">Harga tertinggi</option><option value="area">Luas terbesar</option></select></div>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{r.map(p => <PropertyCard key={p.id} p={p} />)}</div>
    {d && !r.length && <p className="py-16 text-center text-slate-500">Tidak ada ruko yang cocok. Coba longgarkan filter.</p>}</main>
}
export function PropertyDetail() {
  const { id } = useParams(), nav = useNavigate(), [p] = useData(() => getPropertyById(id)), [k, setK] = useState(0), [ask, setAsk] = useState(false), [msg, setMsg] = useState(''), toast = useToast(), me = getSession()
  if (!p) return <p className="p-10 text-center text-slate-500">Memuat…</p>
  const ok = p.status === 'AVAILABLE', rows = [['Kode', p.code], ['Lokasi', p.location], ['Luas tanah', p.landArea + ' m²'], ['Luas bangunan', p.buildingArea + ' m²'], ['Lantai', p.floors], ['Kamar mandi', p.bathrooms], ['Daya listrik', p.power + ' VA']]
  const contact = () => !me ? nav('/login', { state: { from: '/ruko/' + p.id } }) : me.role === 'admin' ? toast('Anda login sebagai admin') : setAsk(true)
  const send = async () => { try { await sendMessage(`[${p.code} – ${p.name}] ${msg}`); toast('Pesan terkirim ke admin'); setAsk(false); setMsg('') } catch (x) { toast(x.message, 'err') } }
  return <main className="mx-auto max-w-6xl px-4 py-8"><Link to="/ruko" className="text-sm text-slate-500">← Kembali ke Katalog</Link>
    <div className="mt-4 grid gap-8 md:grid-cols-2"><div><Img p={p} i={k} className="h-72 w-full rounded-xl" /><div className="mt-2 flex gap-2">{[0, 1, 2].map(i => <button key={i} onClick={() => setK(i)}><Img p={p} i={i} hide className="h-16 w-24 rounded-lg" /></button>)}</div></div>
      <div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold text-navy">{p.name}</h1><Badge s={p.status} /></div><p className="mt-1 text-sm text-slate-500">{p.address}</p>
        <p className="mt-4 text-2xl font-semibold text-navy">{rp(p.priceMonthly)}<span className="text-sm font-normal text-slate-500"> /bulan</span></p><p className="text-sm text-slate-600">Tahunan: {rp(p.priceMonthly * 11)} (hemat 1 bulan)</p>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">{rows.map(([a, b]) => <div key={a} className="rounded-lg bg-mist px-3 py-2"><dt className="text-xs text-slate-500">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>
        <p className="mt-4 text-sm text-slate-700">{p.description}</p><p className="mt-3 text-sm"><b>Fasilitas:</b> {p.facilities.join(', ')}</p>
        <div className="mt-6 flex flex-wrap gap-2"><button className="btn btn-line" onClick={contact}>Hubungi Admin</button><button className="btn btn-gold" disabled={!ok} onClick={() => nav('/sewa/' + p.id)}>Sewa Sekarang</button></div>
        {!ok && <p className="mt-2 text-xs text-rose-600">Ruko ini sedang {p.status === 'RENTED' ? 'disewa' : 'dalam maintenance'}.</p>}</div></div>
    {ask && <Modal title="Hubungi Admin" onClose={() => setAsk(false)}><p className="mb-2 text-sm text-slate-600">Pesan tentang {p.code} – {p.name}. Balasan admin muncul di dashboard Anda.</p><textarea className="inp" rows={4} maxLength={1500} placeholder="Tulis pertanyaan Anda…" value={msg} onChange={e => setMsg(e.target.value)} />
      <div className="mt-3 flex justify-end gap-2"><button className="btn btn-line" onClick={() => setAsk(false)}>Batal</button><button className="btn" disabled={!msg.trim()} onClick={send}>Kirim</button></div></Modal>}</main>
}
export function Login() {
  const [reg, setReg] = useState(false), [f, setF] = useState({ name: '', email: '', password: '', role: 'tenant' }), [err, setErr] = useState(''), nav = useNavigate(), loc = useLocation(), toast = useToast()
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const go = async e => { e.preventDefault(); setErr(''); try { const u = reg ? await register(f) : await login(f.email, f.password); toast('Selamat datang, ' + u.name); nav(loc.state?.from || homeOf(u)) } catch (x) { setErr(x.message) } }
  return <main className="grid min-h-screen place-items-center bg-mist p-4"><form onSubmit={go} className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 shadow-sm">
    <Link to="/" className="text-2xl font-bold text-navy">RU<span className="text-gold">Q</span>O</Link><p className="text-sm text-slate-500">{reg ? 'Buat akun untuk menyewa atau memantau ruko Anda.' : 'Masuk untuk memesan ruko atau mengelola properti.'}</p>
    {reg && <input className="inp" required placeholder="Nama lengkap" value={f.name} onChange={set('name')} />}
    {reg && <select className="inp" value={f.role} onChange={set('role')}><option value="tenant">Saya penyewa (mencari ruko)</option><option value="owner">Saya pemilik ruko</option></select>}
    <input className="inp" type="email" required placeholder="Email" value={f.email} onChange={set('email')} /><input className="inp" type="password" required minLength={reg ? 8 : 1} placeholder={reg ? 'Password (min. 8 karakter)' : 'Password'} value={f.password} onChange={set('password')} />
    {err && <p className="text-sm text-rose-600">{err}</p>}<button className="btn w-full justify-center">{reg ? 'Daftar' : 'Masuk'}</button>
    {!reg && <Link to="/lupa-password" className="block text-center text-xs text-slate-500 underline">Lupa password?</Link>}
    <button type="button" className="w-full text-xs text-slate-500 underline" onClick={() => { setReg(!reg); setErr('') }}>{reg ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}</button></form></main>
}
export function ForgotPassword() {
  const [tab, setTab] = useState(1), [f, setF] = useState({ email: '', code: '', password: '' }), [msg, setMsg] = useState(''), [err, setErr] = useState(''), nav = useNavigate(), toast = useToast()
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const run = fn => async e => { e.preventDefault(); setErr(''); try { await fn() } catch (x) { setErr(x.message) } }
  const send = run(async () => setMsg((await forgotPassword(f.email)).message))
  const reset = run(async () => { await resetPassword(f); toast('Password berhasil diubah. Silakan login.'); nav('/login') })
  return <main className="grid min-h-screen place-items-center bg-mist p-4"><div className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 shadow-sm">
    <Link to="/" className="text-2xl font-bold text-navy">RU<span className="text-gold">Q</span>O</Link><h1 className="font-semibold text-navy">Lupa Password</h1>
    <div className="flex gap-2 text-xs"><button className={`btn flex-1 justify-center ${tab === 1 ? '' : 'btn-line'}`} onClick={() => { setTab(1); setErr('') }}>1. Minta kode</button><button className={`btn flex-1 justify-center ${tab === 2 ? '' : 'btn-line'}`} onClick={() => { setTab(2); setErr('') }}>2. Punya kode</button></div>
    {tab === 1 ? <form onSubmit={send} className="space-y-3"><p className="text-sm text-slate-500">Permintaan dikirim ke admin lewat sistem. Admin akan memverifikasi identitas Anda lalu memberi kode reset.</p><input className="inp" type="email" required placeholder="Email akun" value={f.email} onChange={set('email')} />{msg && <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-700">{msg}</p>}{err && <p className="text-sm text-rose-600">{err}</p>}<button className="btn w-full justify-center">Kirim permintaan</button></form>
    : <form onSubmit={reset} className="space-y-3"><input className="inp" type="email" required placeholder="Email akun" value={f.email} onChange={set('email')} /><input className="inp uppercase" required placeholder="Kode dari admin" value={f.code} onChange={set('code')} /><input className="inp" type="password" required minLength={8} placeholder="Password baru (min. 8 karakter)" value={f.password} onChange={set('password')} />{err && <p className="text-sm text-rose-600">{err}</p>}<button className="btn w-full justify-center">Ubah password</button></form>}
    <Link to="/login" className="block text-center text-xs text-slate-500 underline">Kembali ke login</Link></div></main>
}
