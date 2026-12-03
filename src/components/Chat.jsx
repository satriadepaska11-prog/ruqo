import { useEffect, useRef, useState } from 'react'
import { sendMessage } from '../services'
import { useToast } from './ui'
export default function Chat({ messages, ownerId, me, onSent }) {
  const [t, setT] = useState(''), ref = useRef(), toast = useToast()
  useEffect(() => { ref.current?.scrollTo(0, 1e6) }, [messages.length])
  const send = async e => { e.preventDefault(); if (!t.trim()) return; try { await sendMessage(t, ownerId); setT(''); onSent() } catch (x) { toast(x.message, 'err') } }
  return <div className="flex h-96 flex-col rounded-xl border border-slate-200 bg-white">
    <div ref={ref} className="flex-1 space-y-2 overflow-auto p-3">{messages.map(m => <div key={m.id} className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.senderRole === me ? 'ml-auto bg-navy text-white' : 'bg-mist'}`}><p className="whitespace-pre-wrap">{m.body}</p><p className="mt-1 text-[10px] opacity-60">{m.createdAt.slice(0, 16)}</p></div>)}
      {!messages.length && <p className="text-sm text-slate-500">Belum ada pesan. Mulai percakapan di bawah.</p>}</div>
    <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-2"><input className="inp" value={t} onChange={e => setT(e.target.value)} placeholder="Tulis pesan…" maxLength={2000} /><button className="btn">Kirim</button></form></div>
}
