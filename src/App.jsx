import { useEffect, useState } from 'react'

const DEFAULT_BACKEND =
  'https://script.google.com/macros/s/AKfycbwmBrOQkMPcle4EWC-2btlu3HXtLblAZ5094hS-ciJ9xyJfz06EVTTSMu1cLPTsOMo4/exec'

async function api(backend, body) {
  const res = await fetch(backend, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  })
  return res.json()
}

export default function App() {
  const [backend, setBackend] = useState(
    () => localStorage.getItem('usaltfarmdm-backend') || DEFAULT_BACKEND)
  const [adminKey, setAdminKey] = useState(
    () => localStorage.getItem('usaltfarmdm-admin-key') || '')
  const [counts, setCounts] = useState(null)
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState([])

  useEffect(() => { localStorage.setItem('usaltfarmdm-backend', backend) }, [backend])
  useEffect(() => { localStorage.setItem('usaltfarmdm-admin-key', adminKey) }, [adminKey])

  function note(text) {
    const time = new Date().toTimeString().slice(0, 8)
    setLog((l) => [`${time} ${text}`, ...l])
  }

  async function checkCounts() {
    setBusy(true)
    try {
      const data = await api(backend, { action: 'admin_counts', adminKey })
      if (!data.ok) {
        note(`❌ ${data.error}`)
        setCounts(null)
      } else {
        setCounts(data.counts)
        const total = Object.values(data.counts).reduce((a, b) => a + b, 0)
        note(`✅ 連線成功，合共 ${total} 行資料`)
      }
    } catch (err) {
      note(`❌ 連唔到後端：${err.message}`)
    }
    setBusy(false)
  }

  async function clearAll() {
    if (confirmText !== 'CLEAR') return
    if (!window.confirm('真係清空成個 Sheet 所有資料（保留欄名）？冇得還原。')) return
    setBusy(true)
    try {
      const data = await api(backend, { action: 'admin_clear', adminKey })
      if (!data.ok) {
        note(`❌ ${data.error}`)
      } else {
        const total = Object.values(data.cleared).reduce((a, b) => a + b, 0)
        note(`🧹 已清空，合共刪咗 ${total} 行`)
        Object.entries(data.cleared).forEach(([tab, n]) => note(`　${tab}: -${n} 行`))
        setConfirmText('')
        setCounts(Object.fromEntries(Object.keys(data.cleared).map((t) => [t, 0])))
      }
    } catch (err) {
      note(`❌ 連唔到後端：${err.message}`)
    }
    setBusy(false)
  }

  return (
    <div className="page">
      <header>
        <h1>🧂 寒港官堂鹽田 DM 管理</h1>
        <p className="sub">後端 Google Sheet 管理工具，俾 DM 用。</p>
      </header>

      <section className="card">
        <h2>連線</h2>
        <label>
          後端 URL
          <input value={backend} onChange={(e) => setBackend(e.target.value)} />
        </label>
        <label>
          Admin Key（Apps Script 嘅 ADMIN_KEY）
          <input type="password" value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)} />
        </label>
        <button type="button" disabled={busy || !adminKey} onClick={checkCounts}>
          檢查連線 / 查看各 tab 行數
        </button>
        {counts && (
          <table>
            <thead><tr><th>tab</th><th>資料行數</th></tr></thead>
            <tbody>
              {Object.entries(counts).map(([tab, n]) => (
                <tr key={tab}><td>{tab}</td><td>{n}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card danger">
        <h2>🗑️ 清空 Sheet</h2>
        <p>
          刪走成個 Sheet <strong>每一個 tab</strong> 嘅所有資料行，
          只保留第一行欄名。玩家帳號、secrets、state、feed、notes、chats
          全部冇晒，冇得還原。（meta 嘅 schema_version 行會喺下次請求時自動加返。）
        </p>
        <label>
          輸入 CLEAR 確認
          <input value={confirmText} placeholder="CLEAR"
            onChange={(e) => setConfirmText(e.target.value)} />
        </label>
        <button type="button" className="clear"
          disabled={busy || !adminKey || confirmText !== 'CLEAR'}
          onClick={clearAll}>
          清空所有資料（保留欄名）
        </button>
      </section>

      {log.length > 0 && (
        <section className="card">
          <h2>紀錄</h2>
          <pre>{log.join('\n')}</pre>
        </section>
      )}
    </div>
  )
}
