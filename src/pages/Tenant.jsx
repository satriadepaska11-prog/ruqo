import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getAll, getSession, createBooking, payTransaction, syncPayment } from '../services'
import Chat from '../components/Chat'
import { Badge, Stat, Table, useData, useToast, Img } from '../components/ui'
import { addMonths, fmtDate, rp } from '../utils/helpers'
export function Booking() {
  const { id } = useParams(), u = getSession(), nav = useNavigate(), toast = useToast(), [d] = useData(getAll)
  const [step, setStep] = useState(1), [err, setErr] = useState({}), [f, setF] = useState(null)
  if (!d) return null
  const p = d.properties.find(x => x.id === id), t = d.tenants.find(x => x.userId === u.id)
  if (!p || p.status !== 'AVAILABLE') return <p className="p-10 text-center">Ruko tidak tersedia untuk disewa. <Link className="underline" to="/ruko">Kembali ke katalog</Link></p>
  const F = f || { name: t?.name || u.name, nik: t?.nik || '', phone: t?.phone || '', email: t?.email || u.email, address: t?.address || '', start: '', duration: 12, unit: 'bulan', note: '' }
  const set = k => e => setF({ ...F, [k]: e.target.value })
  const months = F.unit === 'tahun' ? F.duration * 12 : +F.duration, total = F.unit === 'tahun' ? p.priceMonthly * 11 * F.duration : p.priceMonthly * months, dp = Math.round(total * .3)
  const next = () => {
    const e = {}
    if (step === 1) { if (!F.name.trim()) e.name = 'Wajib diisi'; if (!/^\d{16}$/.test(F.nik)) e.nik = 'NIK harus 16 digit angka'; if (!/^08\d{8,11}$/.test(F.phone)) e.phone = 'Format 08xxxxxxxxxx'; if (!/\S+@\S+\.\S+/.test(F.email)) e.email = 'Email tidak valid'; if (!F.address.trim()) e.address = 'Wajib diisi' }
    if (step === 2) { if (!F.start || F.start < new Date().toISOString().slice(0, 10)) e.start = 'Pilih tanggal mulai hari ini atau setelahnya'; if (!(F.duration >= 1)) e.duration = 'Minimal 1' }
    setErr(e); if (!Object.keys(e).length) setStep(step + 1)
  }
  const submit = async () => { try { const x = await createBooking({ property: p, form: F }); toast('Pemesanan berhasil dibuat: ' + x.number); nav('/bayar/' + x.id) } catch (x) { toast(x.message, 'err'); setStep(2) } }
  const In = ({ k, label, ...r }) => <label className="block text-sm">{label}<input className="inp mt-1" value={F[k]} onChange={set(k)} {...r} />{err[k] && <span className="text-xs text-rose-600">{err[k]}</span>}</label>
  return <main className="mx-auto max-w-2xl px-4 py-8"><h1 className="text-2xl font-semibold text-navy">Sewa {p.name}</h1>
    <div className="my-4 flex gap-2 text-xs">{['Properti', 'Data Penyewa', 'Detail Sewa', 'Ringkasan'].map((s, i) => <span key={s} className={`flex-1 rounded-full py-1 text-center ${i <= step ? 'bg-navy text-white' : 'bg-mist text-slate-500'}`}>{s}</span>)}</div>
    <div className="space-y-3 rounded-xl border border-slate-200 p-5">
      {step === 1 && <>{In({ k: 'name', label: 'Nama lengkap' })}{In({ k: 'nik', label: 'Nomor identitas (NIK, 16 digit)', maxLength: 16 })}{In({ k: 'phone', label: 'Nomor telepon' })}{In({ k: 'email', label: 'Email' })}{In({ k: 'address', label: 'Alamat' })}</>}
      {step === 2 && <><p className="text-sm text-slate-600">{p.code} · {p.name} · {rp(p.priceMonthly)}/bulan</p>{In({ k: 'start', label: 'Tanggal mulai sewa', type: 'date' })}
        <div className="grid grid-cols-2 gap-3">{In({ k: 'duration', label: 'Durasi', type: 'number', min: '1' })}<label className="text-sm">Satuan<select className="inp mt-1" value={F.unit} onChange={set('unit')}><option value="bulan">Bulanan</option><option value="tahun">Tahunan</option></select></label></div><label className="block text-sm">Catatan<textarea className="inp mt-1" value={F.note} onChange={set('note')} /></label></>}
      {step === 3 && <dl className="space-y-2 text-sm">{[['Ruko', `${p.code} – ${p.name}`], ['Penyewa', F.name], ['Periode', `${fmtDate(F.start)} – ${fmtDate(addMonths(F.start, months))}`], ['Durasi', `${F.duration} ${F.unit}`], ['Total biaya sewa', rp(total)], ['Uang muka (DP 30%)', rp(dp)], ['Sisa pembayaran', rp(total - dp)]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-slate-100 pb-1"><dt className="text-slate-500">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>}
      <div className="flex justify-between pt-2">{step > 1 ? <button className="btn btn-line" onClick={() => setStep(step - 1)}>Kembali</button> : <span />}{step < 3 ? <button className="btn" onClick={next}>Lanjut</button> : <button className="btn btn-gold" onClick={submit}>Buat Pesanan</button>}</div></div></main>
}
const useTrx = id => { const [d, re] = useData(getAll), u = getSession(); const x = d?.transactions.find(t => t.id === id); const tn = d?.tenants.find(t => t.id === x?.tenantId); return { d, re, x, tn, p: d?.properties.find(p => p.id === x?.propertyId), pay: d?.payments.find(p => p.transactionId === id), r: d?.rentals.find(r => r.id === x?.rentalId), denied: d && (!x || (u.role !== 'admin' && tn?.userId !== u.id)) } }
export function Payment() {
  const { id } = useParams(), toast = useToast(), { d, x, p, pay, denied } = useTrx(id), [busy, setBusy] = useState(false)
  if (!d) return null; if (denied) return <p className="p-10 text-center">Transaksi tidak ditemukan atau akses ditolak.</p>
  if (pay.status === 'PAID') return <p className="p-10 text-center">Pembayaran sudah diterima. <Link className="underline" to={'/invoice/' + id}>Lihat invoice</Link></p>
  if (pay.status === 'FAILED') return <p className="p-10 text-center">Pembayaran gagal atau kedaluwarsa. <Link className="underline" to="/ruko">Pesan ulang</Link></p>
  const go = async () => { setBusy(true); try { const r = await payTransaction(id); window.location.href = r.redirect_url } catch (e) { toast(e.message, 'err'); setBusy(false) } }
  return <main className="mx-auto max-w-2xl px-4 py-8"><h1 className="text-2xl font-semibold text-navy">Pembayaran {x.number}</h1><p className="text-sm text-slate-500">{p.name} · Status: <Badge s={pay.status} /></p>
    <div className="my-4 rounded-xl bg-navy p-4 text-white"><p className="text-xs text-slate-300">Nominal pembayaran (DP 30%)</p><p className="text-2xl font-semibold">{rp(pay.amount)}</p></div>
    <p className="mb-4 text-sm text-slate-600">Anda akan diarahkan ke halaman pembayaran Midtrans. Tersedia transfer bank (virtual account), QRIS, dan e-wallet. Setelah selesai, status diperbarui otomatis.</p>
    <button className="btn btn-gold" disabled={busy} onClick={go}>{busy ? 'Menyiapkan…' : 'Bayar Sekarang'}</button></main>
}
export function Invoice() {
  const { id } = useParams(), { d, x, tn, p, pay, r, denied } = useTrx(id), u = getSession()
  if (!d) return null; if (denied) return <p className="p-10 text-center">Invoice tidak ditemukan atau akses ditolak.</p>
  const L = [['Nomor invoice', x.invoiceNo], ['Nomor transaksi', x.number], ['Tanggal transaksi', fmtDate(x.createdAt)], ['Nama penyewa', tn.name], ['Telepon', tn.phone], ['Kode properti', p.code], ['Nama ruko', p.name], ['Periode sewa', `${fmtDate(r.start)} – ${fmtDate(r.end)}`], ['Durasi sewa', r.months + ' bulan'], ['Total nilai sewa', rp(x.total)], ['Total pembayaran', rp(pay.amount)], ['Metode pembayaran', pay.method || '-']]
  return <main className="min-h-screen bg-mist p-4 print:bg-white print:p-0"><div className="no-print mx-auto mb-4 flex max-w-[210mm] gap-2"><button className="btn btn-gold" onClick={() => window.print()}>Cetak Invoice</button><button className="btn btn-line" onClick={() => window.print()}>Simpan sebagai PDF</button><Link className="btn btn-line" to={u.role === 'admin' ? '/admin/transaksi' : '/akun'}>Kembali ke Dashboard</Link></div>
    <div className="mx-auto min-h-[250mm] max-w-[210mm] bg-white p-10 shadow-sm print:shadow-none"><div className="flex items-start justify-between border-b-2 border-gold pb-4"><div><p className="text-3xl font-bold text-navy">RU<span className="text-gold">Q</span>O</p><p className="text-xs text-slate-500">Find Your Space, Grow Your Business.</p></div><div className="text-right"><p className="text-xl font-semibold text-navy">INVOICE</p><Badge s={pay.status} /></div></div>
      <dl className="mt-6 divide-y divide-slate-100 text-sm">{L.map(([a, b]) => <div key={a} className="flex justify-between py-2"><dt className="text-slate-500">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>
      <p className="mt-8 text-xs text-slate-500">Invoice ini dibuat otomatis oleh sistem RUQO.</p></div></main>
}
export function Account() {
  const u = getSession(), [d, re] = useData(getAll), done = useRef(false)
  useEffect(() => { const i = setInterval(re, 8000); return () => clearInterval(i) }, [])
  useEffect(() => { if (!d || done.current) return; done.current = true; const pend = d.transactions.filter(x => x.status === 'PENDING'); if (pend.length) Promise.all(pend.map(x => syncPayment(x.id).catch(() => ({})))).then(r => r.some(y => y.changed) && re()) }, [d])
  if (!d) return null
  const t = d.tenants.find(x => x.userId === u.id), X = d.transactions.filter(x => x.tenantId === t?.id), R = d.rentals.filter(r => r.tenantId === t?.id && r.status === 'ACTIVE'), nm = id => d.properties.find(p => p.id === id)
  const last = [...R].sort((a, b) => a.end.localeCompare(b.end))[0]
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-8"><h1 className="text-2xl font-semibold text-navy">Halo, {u.name}</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Total penyewaan" value={d.rentals.filter(r => r.tenantId === t?.id).length} /><Stat label="Ruko disewa aktif" value={R.length} /><Stat label="Pembayaran pending" value={X.filter(x => x.status === 'PENDING').length} /><Stat label="Kontrak berakhir terdekat" value={last ? fmtDate(last.end) : '-'} /></div>
    <section><h2 className="mb-2 font-semibold text-navy">Penyewaan Saya</h2><div className="grid gap-3 sm:grid-cols-2">{R.map(r => <div key={r.id} className="flex gap-3 rounded-xl border border-slate-200 p-3"><Img p={nm(r.propertyId)} className="h-20 w-28 rounded-lg" /><div className="text-sm"><b>{nm(r.propertyId).name}</b><p className="text-slate-500">{fmtDate(r.start)} – {fmtDate(r.end)}</p></div></div>)}{!R.length && <p className="text-sm text-slate-500">Belum ada penyewaan aktif. <Link className="underline" to="/ruko">Cari ruko</Link></p>}</div></section>
    <section><h2 className="mb-2 font-semibold text-navy">Riwayat Transaksi & Invoice</h2><Table rows={X} cols={[{ h: 'Transaksi', r: x => x.number }, { h: 'Ruko', r: x => nm(x.propertyId).code }, { h: 'Tanggal', r: x => fmtDate(x.createdAt) }, { h: 'Total', r: x => rp(x.total) }, { h: 'Status', r: x => <Badge s={x.status} /> }, { h: '', r: x => x.status === 'PENDING' ? <Link className="btn !py-1" to={'/bayar/' + x.id}>Bayar</Link> : x.status === 'PAID' ? <Link className="btn btn-line !py-1" to={'/invoice/' + x.id}>Invoice</Link> : null }]} /></section>
    <section><h2 className="mb-2 font-semibold text-navy">Pesan ke Admin</h2><Chat messages={d.messages || []} me="tenant" onSent={re} /></section></main>
}
