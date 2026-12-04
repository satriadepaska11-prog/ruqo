import { useEffect, useRef, useState } from 'react'
import { Image as ImageIcon, MapPin } from 'lucide-react'
import { getMessageImage, sendMessage } from '../services'
import { Modal, useToast } from './ui'
const cache = new Map()
function ChatImage({ id, onOpen }) {
  const [src, setSrc] = useState(cache.get(id))
  useEffect(() => { if (src) return; getMessageImage(id).then(r => { cache.set(id, r.data); setSrc(r.data) }).catch(() => setSrc('error')) }, [id])
  if (src === 'error') return <p className="text-xs opacity-70">Gambar tidak dapat dimuat</p>
  return src ? <img src={src} alt="Foto" onClick={() => onOpen(src)} className="max-h-48 cursor-pointer rounded-md" /> : <div className="h-24 w-36 animate-pulse rounded-md bg-slate-200" />
}
function Place({ m }) {
  let p; try { p = JSON.parse(m.data) } catch { return <p className="text-xs opacity-70">Lokasi tidak valid</p> }
  return <div className="space-y-1"><p className="flex items-center gap-1 font-medium"><MapPin size={14} />Lokasi dibagikan</p><p className="text-xs opacity-80">{p.lat}, {p.lng}</p>
    <a className="text-xs underline" href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noopener noreferrer">Buka di Google Maps</a></div>
}
// Perkecil foto di browser (maks. 1280 px, JPEG) agar ringan dikirim
const shrink = file => new Promise((ok, no) => {
  const img = new Image(), url = URL.createObjectURL(file)
  img.onload = () => {
    const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'), x = c.getContext('2d')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
    let d = c.toDataURL('image/jpeg', 0.8); if (d.length > 1.9e6) d = c.toDataURL('image/jpeg', 0.5); ok(d) }
  img.onerror = () => no(new Error('File bukan gambar yang valid')); img.src = url })
export default function Chat({ messages, ownerId, me, onSent }) {
  const [t, setT] = useState(''), [busy, setBusy] = useState(false), [big, setBig] = useState(null), ref = useRef(), file = useRef(), toast = useToast()
  useEffect(() => { ref.current?.scrollTo(0, 1e6) }, [messages.length])
  const send = async (extra = {}) => { setBusy(true); try { await sendMessage(t, ownerId, extra); setT(''); onSent() } catch (x) { toast(x.message, 'err') } setBusy(false) }
  const text = e => { e.preventDefault(); if (t.trim() && !busy) send() }
  const pick = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return
    if (!f.type.startsWith('image/')) return toast('Pilih file gambar (JPG, PNG, atau WebP)', 'err')
    try { send({ type: 'image', data: await shrink(f) }) } catch (x) { toast(x.message, 'err') } }
  const where = () => {
    if (!navigator.geolocation) return toast('Perangkat ini tidak mendukung lokasi', 'err')
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      p => { setBusy(false); send({ type: 'location', data: { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) } }) },
      () => { setBusy(false); toast('Lokasi tidak bisa diambil. Izinkan akses lokasi pada browser Anda.', 'err') }, { enableHighAccuracy: true, timeout: 15000 }) }
  return <div className="flex h-96 flex-col rounded-xl border border-slate-200 bg-white">
    <div ref={ref} className="flex-1 space-y-2 overflow-auto p-3">{messages.map(m => <div key={m.id} className={`max-w-[80%] space-y-1 rounded-lg px-3 py-2 text-sm ${m.senderRole === me ? 'ml-auto bg-navy text-white' : 'bg-mist'}`}>
      {m.type === 'image' && <ChatImage id={m.id} onOpen={setBig} />}{m.type === 'location' && <Place m={m} />}
      {m.body && <p className="whitespace-pre-wrap">{m.body}</p>}<p className="text-[10px] opacity-60">{m.createdAt.slice(0, 16)}</p></div>)}
      {!messages.length && <p className="text-sm text-slate-500">Belum ada pesan. Mulai percakapan di bawah.</p>}</div>
    <form onSubmit={text} className="flex items-center gap-2 border-t border-slate-200 p-2">
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={pick} />
      <button type="button" className="btn btn-line !px-2" title="Kirim foto" aria-label="Kirim foto" disabled={busy} onClick={() => file.current.click()}><ImageIcon size={16} /></button>
      <button type="button" className="btn btn-line !px-2" title="Bagikan lokasi" aria-label="Bagikan lokasi" disabled={busy} onClick={where}><MapPin size={16} /></button>
      <input className="inp" value={t} onChange={e => setT(e.target.value)} placeholder="Tulis pesan atau keterangan…" maxLength={2000} /><button className="btn" disabled={busy}>Kirim</button></form>
    {big && <Modal title="Foto" onClose={() => setBig(null)}><img src={big} alt="Foto" className="mx-auto max-h-[70vh] rounded" /></Modal>}</div>
}
