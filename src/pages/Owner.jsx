import { useEffect } from 'react'
import { getAll, getSession } from '../services'
import { Badge, Img, Stat, Table, useData } from '../components/ui'
import Chat from '../components/Chat'
import { fmtDate, rp } from '../utils/helpers'
export default function Owner() {
  const u = getSession(), [d, re] = useData(getAll)
  useEffect(() => { const i = setInterval(re, 5000); return () => clearInterval(i) }, [])
  if (!d) return null
  const P = d.properties, c = s => P.filter(p => p.status === s).length, pn = id => P.find(p => p.id === id), tn = id => d.tenants.find(t => t.id === id), rn = id => d.rentals.find(r => r.id === id)
  const income = d.payments.filter(p => p.status === 'PAID').reduce((a, p) => a + p.amount, 0)
  return <main className="mx-auto max-w-6xl space-y-8 px-4 py-8"><div><h1 className="text-2xl font-semibold text-navy">Dashboard Pemilik</h1><p className="text-sm text-slate-500">{u.name} · memantau properti Anda yang dikelola RUQO</p></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Total ruko Anda" value={P.length} /><Stat label="Disewa" value={c('RENTED')} /><Stat label="Tersedia" value={c('AVAILABLE')} /><Stat label="Pembayaran diterima" value={rp(income)} /></div>
    <section><h2 className="mb-2 font-semibold text-navy">Properti Saya</h2><Table rows={P} empty="Belum ada properti yang terhubung ke akun Anda. Hubungi admin lewat chat di bawah." cols={[{ h: 'Foto', r: p => <Img p={p} className="h-10 w-14 rounded" /> }, { h: 'Kode', r: p => p.code }, { h: 'Nama', r: p => p.name }, { h: 'Lokasi', r: p => p.location }, { h: 'Harga/bulan', r: p => rp(p.priceMonthly) }, { h: 'Status', r: p => <Badge s={p.status} /> }]} /></section>
    <section><h2 className="mb-2 font-semibold text-navy">Penyewaan & Transaksi</h2><Table rows={d.transactions} empty="Belum ada transaksi pada properti Anda." cols={[{ h: 'Transaksi', r: x => x.number }, { h: 'Ruko', r: x => pn(x.propertyId)?.code }, { h: 'Penyewa', r: x => tn(x.tenantId)?.name }, { h: 'Telepon', r: x => tn(x.tenantId)?.phone }, { h: 'Periode', r: x => `${fmtDate(rn(x.rentalId)?.start)} – ${fmtDate(rn(x.rentalId)?.end)}` }, { h: 'Total', r: x => rp(x.total) }, { h: 'Status', r: x => <Badge s={x.status} /> }]} /></section>
    <section><h2 className="mb-2 font-semibold text-navy">Pesan ke Admin</h2><Chat messages={d.messages || []} me="owner" onSent={re} /></section></main>
}
