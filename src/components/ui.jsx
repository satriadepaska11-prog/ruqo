import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { X, MapPin, Maximize, Layers } from 'lucide-react'
import { imgOf, PLACEHOLDER } from '../config/propertyImages'
import { rp } from '../utils/helpers'
export const Img = ({ p, i = 0, hide, className = '' }) => (
  <img alt={p.code} src={i === 0 && p.photo ? p.photo : imgOf(p.code, i)} className={'object-cover bg-slate-200 ' + className}
    onError={e => { e.currentTarget.onerror = null; hide ? (e.currentTarget.style.display = 'none') : (e.currentTarget.src = PLACEHOLDER) }} />)
export const Modal = ({ title, onClose, children }) => (
  <div className="no-print fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" onClick={onClose}>
    <div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()}>
      <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold text-navy">{title}</h3><button onClick={onClose} aria-label="Tutup"><X size={18} /></button></div>{children}</div></div>)
const C = { AVAILABLE: 'emerald', PAID: 'emerald', Aktif: 'emerald', ACTIVE: 'emerald', RENTED: 'amber', PENDING: 'amber', Draft: 'slate', MAINTENANCE: 'rose', FAILED: 'rose', Dibatalkan: 'rose', CANCELLED: 'rose', Berakhir: 'slate' }
const CL = { emerald: 'bg-emerald-100 text-emerald-700', amber: 'bg-amber-100 text-amber-700', rose: 'bg-rose-100 text-rose-700', slate: 'bg-slate-100 text-slate-600' }
export const Badge = ({ s }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CL[C[s] || 'slate']}`}>{s}</span>
export const Stat = ({ label, value }) => <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-xl font-semibold text-navy">{value}</p></div>
export const Table = ({ cols, rows, empty = 'Belum ada data.' }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white text-sm"><table className="w-full"><thead><tr>{cols.map(c => <th key={c.h} className="th">{c.h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.id || i}>{cols.map(c => <td key={c.h} className="td">{c.r(r)}</td>)}</tr>)}</tbody></table>
    {!rows.length && <p className="p-6 text-center text-slate-500">{empty}</p>}</div>)
export const useData = (fn) => { const [d, setD] = useState(); const [n, setN] = useState(0); useEffect(() => { fn().then(setD).catch(() => setD(null)) }, [n]); return [d, () => setN(x => x + 1)] }
const T = createContext()
export const useToast = () => useContext(T)
export function ToastProvider({ children }) {
  const [t, setT] = useState([])
  const push = useCallback((m, type = 'ok') => { const id = Math.random(); setT(x => [...x, { id, m, type }]); setTimeout(() => setT(x => x.filter(i => i.id !== id)), 3500) }, [])
  return <T.Provider value={push}>{children}<div className="no-print fixed bottom-4 right-4 z-[60] space-y-2">{t.map(i => <div key={i.id} className={`rounded-lg border-l-4 border-gold px-4 py-3 text-sm text-white shadow-lg ${i.type === 'err' ? 'bg-rose-700' : 'bg-navy'}`}>{i.m}</div>)}</div></T.Provider>
}
export const PropertyCard = ({ p }) => (
  <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <div className="relative"><Img p={p} className="h-44 w-full" /><span className="absolute left-3 top-3 rounded bg-white/90 px-2 py-0.5 text-xs font-medium text-navy">{p.code}</span><span className="absolute right-3 top-3"><Badge s={p.status} /></span></div>
    <div className="space-y-2 p-4"><h3 className="font-semibold text-navy">{p.name}</h3>
      <p className="flex gap-1 text-xs text-slate-500"><MapPin size={14} className="shrink-0" />{p.address}</p>
      <p className="flex gap-4 text-xs text-slate-600"><span className="flex gap-1"><Maximize size={14} />{p.buildingArea} m²</span><span className="flex gap-1"><Layers size={14} />{p.floors} lantai</span><span>{p.location}</span></p>
      <div className="flex items-center justify-between pt-1"><p className="text-sm font-semibold text-navy">{rp(p.priceMonthly)}<span className="text-xs font-normal text-slate-500"> /bulan</span></p>
        <Link to={`/ruko/${p.id}`} className="btn btn-gold !py-1.5">Lihat Detail</Link></div></div></div>)
