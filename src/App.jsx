import { useEffect, useState } from 'react'

const SKILLS = [
  '運動 Athletics', '雜技 Acrobatics', '巧手 Sleight of Hand', '隱匿 Stealth',
  '奧秘 Arcana', '歷史 History', '調查 Investigation', '自然 Nature',
  '宗教 Religion', '馴獸 Animal Handling', '洞悉 Insight', '醫藥 Medicine',
  '察覺 Perception', '求生 Survival', '欺瞞 Deception', '威嚇 Intimidation',
  '表演 Performance', '遊說 Persuasion',
]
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
  const [pending, setPending] = useState(null)
  const [replies, setReplies] = useState({})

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


  async function loadPending() {
    setBusy(true)
    try {
      const data = await api(backend, { action: 'admin_pending', adminKey })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        setPending(data.pending)
        note(`📥 待裁決社交／探索：${data.pending.length} 項`)
      }
    } catch (err) {
      note(`❌ 連唔到後端：${err.message}`)
    }
    setBusy(false)
  }

  function setReply(id, key, value) {
    setReplies((r) => ({ ...r, [id]: { ...(r[id] || {}), [key]: value } }))
  }

  async function sendReply(entry) {
    const reply = replies[entry.id] || {}
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_reply', adminKey, entryId: entry.id,
        reply: {
          main: reply.main || '', action: reply.action || '',
          skill: reply.skill || SKILLS[0],
          threshold: Number(reply.threshold) || 10,
          success: reply.success || '', fail: reply.fail || '',
        },
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`✅ 已回覆 ${entry.author} 嘅${entry.type}`)
        setPending((list) => list.filter((e) => e.id !== entry.id))
      }
    } catch (err) {
      note(`❌ 連唔到後端：${err.message}`)
    }
    setBusy(false)
  }

  return (
    <div className="page">
      <header>
        <h1>🧂 寒港官堂鹽地 DM 管理</h1>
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


      <section className="card">
        <h2>📥 待裁決（社交／探索）</h2>
        <button type="button" disabled={busy || !adminKey} onClick={loadPending}>
          載入待裁決
        </button>
        {pending && pending.length === 0 && <p>冇待裁決項目。</p>}
        {pending && pending.map((entry) => {
          const reply = replies[entry.id] || {}
          return (
            <div key={entry.id} className="pending-entry">
              <p><strong>{entry.author}</strong> · {entry.type}
                {entry.place ? ` · ${entry.place}` : ''} · {entry.at}</p>
              <p>{entry.text}</p>
              <label>主訊息
                <textarea rows={3} value={reply.main || ''}
                  onChange={(e) => setReply(entry.id, 'main', e.target.value)} />
              </label>
              <label>行動
                <input value={reply.action || ''} placeholder="例如：同經理傾偈"
                  onChange={(e) => setReply(entry.id, 'action', e.target.value)} />
              </label>
              <label>技能
                <select value={reply.skill || SKILLS[0]}
                  onChange={(e) => setReply(entry.id, 'skill', e.target.value)}>
                  {SKILLS.map((skill) => (
                    <option key={skill} value={skill}>{skill}</option>
                  ))}
                </select>
              </label>
              <label>門檻（DC）
                <input type="number" value={reply.threshold ?? 10}
                  onChange={(e) => setReply(entry.id, 'threshold', e.target.value)} />
              </label>
              <label>成功訊息
                <textarea rows={2} value={reply.success || ''}
                  onChange={(e) => setReply(entry.id, 'success', e.target.value)} />
              </label>
              <label>失敗訊息
                <textarea rows={2} value={reply.fail || ''}
                  onChange={(e) => setReply(entry.id, 'fail', e.target.value)} />
              </label>
              <button type="button" disabled={busy || !reply.main || !reply.action}
                onClick={() => sendReply(entry)}>
                送出回覆
              </button>
            </div>
          )
        })}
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
