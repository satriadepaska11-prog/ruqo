export const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10) }
export const fmtDate = d => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
export const downloadCSV = (rows, name) => {
  if (!rows.length) return
  const k = Object.keys(rows[0]), q = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '\ufeff' + [k.map(q).join(','), ...rows.map(r => k.map(c => q(r[c])).join(','))].join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click()
}
