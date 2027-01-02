import React, { useEffect, useState } from 'react'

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

function fmtDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} `
    + `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function PlaceMap({ value, onPick, readOnly, playerPos }) {
  const ref = React.useRef(null)
  React.useEffect(() => {
    let map
    function init() {
      if (!ref.current || !window.L) return
      map = window.L.map(ref.current).setView(
        value ? [value.lat, value.lng] : [22.32, 114.2], 12)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
      let marker = value ? window.L.marker([value.lat, value.lng]).addTo(map) : null
      if (playerPos) window.L.marker([playerPos.lat, playerPos.lng], {
        icon: window.L.divIcon({ className: '', html: '🙂', iconSize: [24, 24], iconAnchor: [12, 12] }),
      }).addTo(map).bindTooltip('玩家位置')
      if (!readOnly) map.on('click', (e) => {
        if (marker) marker.remove()
        marker = window.L.marker(e.latlng).addTo(map)
        onPick({ lat: e.latlng.lat, lng: e.latlng.lng })
      })
    }
    if (window.L) init()
    else {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(css)
      const js = document.createElement('script')
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      js.onload = init
      document.head.appendChild(js)
    }
    return () => { if (map) map.remove() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div ref={ref} style={{ height: 220, borderRadius: 8 }} />
}


function outcomeValid(outcome) {
  return ((outcome || {}).loseItems || []).every((i) =>
    !i.name || Number(i.fallback) > 0)
}

function OutcomeEditor({ label, outcome, onChange, loseOptions, loseLabel }) {
  const o = outcome || {}
  const gain = o.gainItems || []
  const lose = o.loseItems || []
  const setOutcome = (patch) => onChange({ ...o, ...patch })
  return (
    <div className="counter-box">
      <h4>{label}後果</h4>
      <label>金錢變化 $（正數得到，負數失去，可跌至負數）
        <input type="number" value={o.money ?? 0}
          onChange={(e) => setOutcome({ money: e.target.value })} />
      </label>
      {gain.map((item, i) => (
        <div key={`g${i}`} className="give-item-row">
          <label>得到物品 {i + 1} 名
            <input value={item.name} placeholder="物品名"
              onChange={(e) => {
                const next = [...gain]
                next[i] = { ...next[i], name: e.target.value }
                setOutcome({ gainItems: next })
              }} />
          </label>
          <label>重量 kg
            <input type="number" step="0.1" min="0"
              value={item.weight} placeholder="1"
              onChange={(e) => {
                const next = [...gain]
                next[i] = { ...next[i], weight: e.target.value }
                setOutcome({ gainItems: next })
              }} />
          </label>
        </div>
      ))}
      <button type="button" className="ghost-btn"
        onClick={() => setOutcome({ gainItems: [...gain, { name: '', weight: '' }] })}>
        ＋ 加一件得到物品</button>
      {lose.map((item, i) => (
        <div key={`l${i}`} className="give-item-row">
          <label>失去物品 {i + 1}（{loseLabel}）
            <select value={item.id || ''}
              onChange={(e) => {
                const picked = (loseOptions || []).find(
                  (x) => x.id === e.target.value)
                const next = [...lose]
                next[i] = picked
                  ? { ...next[i], id: picked.id, name: picked.name }
                  : { ...next[i], id: '', name: '' }
                setOutcome({ loseItems: next })
              }}>
              <option value="">（揀物品）</option>
              {(loseOptions || []).map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.name}{inv.place ? `（${inv.place === 'home' ? '屋企' : '身上'}）` : ''}
                </option>
              ))}
            </select>
          </label>
          <label>fallback $（必填，確認時冇咗件物品就扣）
            <input type="number" min="1" required value={item.fallback ?? ''}
              placeholder="必填"
              onChange={(e) => {
                const next = [...lose]
                next[i] = { ...next[i], fallback: e.target.value }
                setOutcome({ loseItems: next })
              }} />
          </label>
        </div>
      ))}
      <button type="button" className="ghost-btn"
        onClick={() => setOutcome({
          loseItems: [...lose, { id: '', name: '', fallback: '' }] })}>
        ＋ 加一件失去物品</button>
      {!outcomeValid(o) && (
        <p className="fineprint">⚠️ 每件失去物品都要填 fallback $（大過 0）。</p>
      )}
    </div>
  )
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
  const [inbox, setInbox] = useState(null)
  const [playerFilter, setPlayerFilter] = useState('all')
  const [kindFilter, setKindFilter] = useState('all')
  const [chatForms, setChatForms] = useState({})
  const [newChat, setNewChat] = useState({ player: '', contact: '阿高', message: '' })
  const [jobForms, setJobForms] = useState({})
  const [eventForm, setEventForm] = useState({ player: '', mode: 1, message: '' })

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
      const data = await api(backend, { action: 'admin_inbox', adminKey })
      if (!data.ok) note(`❌ ${data.error}（後端要更新 Code.gs 先有 admin_inbox）`)
      else {
        setInbox(data)
        setPending(data.items.filter((i) => i.kind === 'social'))
        note(`📥 收件箱：${data.items.length} 項`)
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
          successOutcome: reply.successOutcome || {},
          failOutcome: reply.failOutcome || {},
        },
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`✅ 已回覆 ${entry.author} 嘅${entry.type}`)
        setPending((list) => list.filter((e) => e.id !== entry.id))
        setInbox((box) => box && ({ ...box, items: box.items.filter((e) => e.id !== entry.id) }))
      }
    } catch (err) {
      note(`❌ 連唔到後端：${err.message}`)
    }
    setBusy(false)
  }

  function setChatForm(id, key, value) {
    setChatForms((f) => ({ ...f, [id]: { ...(f[id] || {}), [key]: value } }))
  }
  async function sendChatReply(entry, decision) {
    const form = chatForms[entry.id] || {}
    const receiveIds = form.receiveIds || []
    const giveItems = (form.giveItems || [{ name: '', weight: '' }])
      .map((x) => typeof x === 'string'
        ? { name: x.trim(), weight: 1 }
        : { name: (x.name || '').trim(), weight: Number(x.weight) || 1 })
      .filter((x) => x.name)
    const counter = decision === 'counter' ? {
      receiveItemIds: receiveIds,
      receiveNames: (entry.inventory || [])
        .filter((i) => receiveIds.includes(i.id)).map((i) => i.name),
      receiveMoney: Number(form.receiveMoney) || 0,
      giveMoney: Number(form.giveMoney) || 0, giveItems,
    } : decision === 'accept' ? {
      giveMoney: Number(form.giveMoney) || 0, giveItems,
    } : null
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_chat_reply', adminKey, entryId: entry.id,
        message: form.message || '', decision, counter,
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`✅ 已回覆 ${entry.author}（${entry.contact}）${decision !== 'none' ? ` · 交易 ${decision}` : ''}`)
        setInbox((box) => box && ({ ...box, items: box.items.filter((e) => e.id !== entry.id) }))
      }
    } catch (err) { note(`❌ 連唔到後端：${err.message}`) }
    setBusy(false)
  }
  async function updateDice(entry) {
    const form = chatForms[entry.id] || {}
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_update_dice', adminKey, entryId: entry.id,
        skill: form.diceSkill || entry.dice?.skill || '遊說 Persuasion',
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`🎲 已改 ${entry.author} ${data.dice.skill} d20 = ${data.dice.roll} (${data.dice.bonus >= 0 ? '+' : ''}${data.dice.bonus}) = ${data.dice.total}`)
        setInbox((box) => box && ({ ...box, items: box.items.map((e) =>
          e.id === entry.id ? { ...e, dice: data.dice } : e) }))
      }
    } catch (err) { note(`❌ 連唔到後端：${err.message}`) }
    setBusy(false)
  }
  async function sendNewChat() {
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_chat_new', adminKey,
        player: newChat.player, contact: newChat.contact, message: newChat.message,
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else { note(`✅ ${newChat.contact} 已傳訊息俾 ${newChat.player}`); setNewChat({ ...newChat, message: '' }) }
    } catch (err) { note(`❌ 連唔到後端：${err.message}`) }
    setBusy(false)
  }
  function setJob(id, idx, key, value) {
    setJobForms((f) => {
      const jobs = [...(f[id] || [{}])]
      jobs[idx] = { ...(jobs[idx] || {}), [key]: value }
      return { ...f, [id]: jobs }
    })
  }
  async function sendJobOffer(entry) {
    const jobs = (jobForms[entry.id] || [{}]).filter((j) => j.manager && j.lat != null && j.lng != null)
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_job_offer', adminKey, entryId: entry.id, jobs,
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`✅ 已俾 ${entry.author} ${jobs.length} 份工`)
        setInbox((box) => box && ({ ...box, items: box.items.filter((e) => e.id !== entry.id) }))
      }
    } catch (err) { note(`❌ ${err.message}`) }
    setBusy(false)
  }
  async function sendEvent() {
    setBusy(true)
    try {
      const data = await api(backend, {
        action: 'admin_event', adminKey,
        player: eventForm.player, mode: Number(eventForm.mode),
        message: eventForm.message, action: eventForm.action || '',
        skill: eventForm.skill || SKILLS[0],
        threshold: Number(eventForm.threshold) || 10,
        success: eventForm.success || '', fail: eventForm.fail || '',
        outcome: eventForm.outcome || {},
        successOutcome: eventForm.successOutcome || {},
        failOutcome: eventForm.failOutcome || {},
      })
      if (!data.ok) note(`❌ ${data.error}`)
      else {
        note(`✅ 已送事件俾 ${eventForm.player}（模式 ${eventForm.mode}）`)
        setEventForm({ ...eventForm, message: '', action: '',
          success: '', fail: '', outcome: {}, successOutcome: {},
          failOutcome: {} })
      }
    } catch (err) { note(`❌ ${err.message}`) }
    setBusy(false)
  }
  const kindLabels = { job: '找工作', social: '社交／探索', chat: '對話（reply）', new: '對話（new）', event: '事件' }
  const inboxItems = (inbox?.items || []).filter((i) =>
    (playerFilter === 'all' || i.author === playerFilter)
    && (kindFilter === 'all' || i.kind === kindFilter))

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
        <h2>📥 DM 收件箱</h2>
        <button type="button" disabled={busy || !adminKey} onClick={loadPending}>
          載入收件箱
        </button>
        {inbox && (
          <>
            <div className="filters">
              <label>玩家
                <select value={playerFilter} onChange={(e) => setPlayerFilter(e.target.value)}>
                  <option value="all">全部玩家</option>
                  {(inbox.players || []).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </label>
              <div className="kind-tabs">
                {['all', 'job', 'social', 'chat', 'new', 'event'].map((kind) => (
                  <button key={kind} type="button"
                    className={kindFilter === kind ? 'kind active' : 'kind'}
                    onClick={() => setKindFilter(kind)}>
                    {kind === 'all' ? '全部' : kindLabels[kind]}
                    {kind !== 'all' && kind !== 'new' && kind !== 'event'
                      ? ` (${inbox.items.filter((i) => i.kind === kind
                        && (playerFilter === 'all' || i.author === playerFilter)).length})`
                      : ''}
                  </button>
                ))}
              </div>
            </div>

            {kindFilter === 'event' ? (() => {
              const detail = (inbox.playerDetails || {})[eventForm.player] || {}
              const inventory = detail.inventory || []
              const mode = Number(eventForm.mode)
              const valid = eventForm.player && eventForm.message.trim()
                && (mode !== 2 || outcomeValid(eventForm.outcome))
                && (mode !== 3 || (eventForm.action
                  && outcomeValid(eventForm.successOutcome)
                  && outcomeValid(eventForm.failOutcome)))
              return (
              <div className="pending-entry">
                <h3>事件：送回應行動俾玩家</h3>
                <label>玩家
                  <select value={eventForm.player}
                    onChange={(e) => setEventForm({ ...eventForm, player: e.target.value })}>
                    <option value="">（揀玩家）</option>
                    {(inbox.players || []).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </label>
                {eventForm.player && (
                  <div className="trade-box">
                    <p>💰 而家金錢：${detail.money ?? 0}</p>
                    <p>🎒 而家物品：{inventory.length
                      ? inventory.map((inv) =>
                        `${inv.name}（${inv.place === 'home' ? '屋企' : '身上'}）`).join('、')
                      : '冇物品'}</p>
                  </div>
                )}
                <label>模式
                  <select value={eventForm.mode}
                    onChange={(e) => setEventForm({ ...eventForm, mode: e.target.value })}>
                    <option value={1}>1. 訊息 only，玩家確認</option>
                    <option value={2}>2. 訊息 + 即時改物品／金錢，玩家確認</option>
                    <option value={3}>3. 擲骰行動（冇離開掣）</option>
                  </select>
                </label>
                <label>訊息
                  <textarea rows={3} value={eventForm.message}
                    onChange={(e) => setEventForm({ ...eventForm, message: e.target.value })} />
                </label>
                {mode === 2 && (
                  <OutcomeEditor label="即時" outcome={eventForm.outcome}
                    loseOptions={inventory} loseLabel="揀玩家而家持有嘅物品"
                    onChange={(o) => setEventForm({ ...eventForm, outcome: o })} />
                )}
                {mode === 3 && (<>
                  <label>行動
                    <input value={eventForm.action || ''} placeholder="例如：避開"
                      onChange={(e) => setEventForm({ ...eventForm, action: e.target.value })} />
                  </label>
                  <label>技能
                    <select value={eventForm.skill || SKILLS[0]}
                      onChange={(e) => setEventForm({ ...eventForm, skill: e.target.value })}>
                      {SKILLS.map((skill) => (
                        <option key={skill} value={skill}>{skill}</option>
                      ))}
                    </select>
                  </label>
                  <label>門檻（DC）
                    <input type="number" value={eventForm.threshold ?? 10}
                      onChange={(e) => setEventForm({ ...eventForm, threshold: e.target.value })} />
                  </label>
                  <label>成功訊息
                    <textarea rows={2} value={eventForm.success || ''}
                      onChange={(e) => setEventForm({ ...eventForm, success: e.target.value })} />
                  </label>
                  <label>失敗訊息
                    <textarea rows={2} value={eventForm.fail || ''}
                      onChange={(e) => setEventForm({ ...eventForm, fail: e.target.value })} />
                  </label>
                  <OutcomeEditor label="成功" outcome={eventForm.successOutcome}
                    loseOptions={inventory} loseLabel="揀玩家而家持有嘅物品"
                    onChange={(o) => setEventForm({ ...eventForm, successOutcome: o })} />
                  <OutcomeEditor label="失敗" outcome={eventForm.failOutcome}
                    loseOptions={inventory} loseLabel="揀玩家而家持有嘅物品"
                    onChange={(o) => setEventForm({ ...eventForm, failOutcome: o })} />
                </>)}
                <button type="button" disabled={busy || !valid} onClick={sendEvent}>
                  送出事件</button>
              </div>
              )
            })() : kindFilter === 'new' ? (
              <div className="pending-entry">
                <h3>對話（new）：NPC 主動傳訊息俾玩家</h3>
                <label>玩家
                  <select value={newChat.player}
                    onChange={(e) => setNewChat({ ...newChat, player: e.target.value })}>
                    <option value="">請選擇</option>
                    {(inbox.players || []).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <label>NPC
                  <input value={newChat.contact}
                    onChange={(e) => setNewChat({ ...newChat, contact: e.target.value })} />
                </label>
                <label>message
                  <textarea rows={3} value={newChat.message}
                    onChange={(e) => setNewChat({ ...newChat, message: e.target.value })} />
                </label>
                <button type="button" disabled={busy || !newChat.player || !newChat.message.trim()}
                  onClick={sendNewChat}>送出</button>
              </div>
            ) : inboxItems.length === 0 ? <p>冇符合篩選嘅項目。</p>
            : inboxItems.map((entry) => {
              const reply = replies[entry.id] || {}
              const form = chatForms[entry.id] || {}
              const giveItems = (form.giveItems || [{ name: '', weight: '' }])
                .map((x) => typeof x === 'string' ? { name: x, weight: '' } : x)
              return (
                <div key={entry.id} className="pending-entry">
                  <p><span className="kind-tag">{kindLabels[entry.kind]}</span>{' '}
                    <strong>{entry.author}</strong>
                    {entry.contact ? ` → ${entry.contact}` : ''}
                    {entry.place ? ` · ${entry.place}` : ''} · {fmtDate(entry.at)}</p>
                  <div className="message-box">{entry.text}</div>
                  {(entry.kind === 'job' || entry.kind === 'social') && (() => {
                    const m = String(entry.place || entry.text || '')
                      .match(/(\d+\.\d+)\s*,\s*(\d+\.\d+)/)
                    return m ? (<>
                      <p className="fineprint">玩家選擇地點（{m[1]}, {m[2]}）</p>
                      <PlaceMap readOnly
                        value={{ lat: Number(m[1]), lng: Number(m[2]) }} />
                    </>) : null
                  })()}
                  {entry.trade && (
                    <div className="trade-box">
                      🤝 交易：俾 {(entry.trade.items || []).map((i) => i.name).join('、') || '無物品'}
                      {entry.trade.money ? ` + $${entry.trade.money}` : ''}
                    </div>
                  )}

                  {entry.kind === 'job' && (<>
                    {(jobForms[entry.id] || [{}]).map((job, idx) => (
                      <div key={idx} className="counter-box">
                        <h4>工作 {idx + 1}</h4>
                        <label>工作名
                          <input value={job.job || ''} placeholder="例如：茶餐廳侍應"
                            onChange={(e) => setJob(entry.id, idx, 'job', e.target.value)} />
                        </label>
                        <p className="fineprint">喺地圖撳地點{job.lat ? `（${job.lat.toFixed(4)}, ${job.lng.toFixed(4)}）` : ''}</p>
                        <PlaceMap value={job.lat ? { lat: job.lat, lng: job.lng } : null}
                          playerPos={(() => { const m = String(entry.place || entry.text || '').match(/(\d+\.\d+)\s*,\s*(\d+\.\d+)/); return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null })()}
                          onPick={(pos) => { setJob(entry.id, idx, 'lat', pos.lat); setJob(entry.id, idx, 'lng', pos.lng) }} />
                        <label>經理名
                          <input value={job.manager || ''}
                            onChange={(e) => setJob(entry.id, idx, 'manager', e.target.value)} />
                        </label>
                        <label>工作描述
                          <textarea rows={2} value={job.description || ''}
                            onChange={(e) => setJob(entry.id, idx, 'description', e.target.value)} />
                        </label>
                        <label>技能
                          <select value={job.skill || SKILLS[0]}
                            onChange={(e) => setJob(entry.id, idx, 'skill', e.target.value)}>
                            {SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </label>
                        <label>門檻（DC）
                          <input type="number" value={job.threshold ?? 10}
                            onChange={(e) => setJob(entry.id, idx, 'threshold', e.target.value)} />
                        </label>
                        <label>成功訊息
                          <textarea rows={2} value={job.success || ''}
                            onChange={(e) => setJob(entry.id, idx, 'success', e.target.value)} />
                        </label>
                        <label>失敗訊息
                          <textarea rows={2} value={job.fail || ''}
                            onChange={(e) => setJob(entry.id, idx, 'fail', e.target.value)} />
                        </label>
                      </div>
                    ))}
                    <button type="button" className="ghost-btn"
                      onClick={() => setJobForms((f) => ({
                        ...f, [entry.id]: [...(f[entry.id] || [{}]), {}] }))}>
                      ＋ 加一份工</button>
                    <button type="button" disabled={busy
                      || !(jobForms[entry.id] || [{}]).some((j) => j.manager && j.lat != null && j.lng != null)}
                      onClick={() => sendJobOffer(entry)}>送出工作</button>
                  </>)}
                  {entry.kind === 'social' && (<>
                    <div className="trade-box">
                      <p>🎲 玩家擲骰：{entry.dice
                        ? `d20 = ${entry.dice.roll}`
                          + `${entry.dice.skill ? `（${entry.dice.skill} ${entry.dice.bonus >= 0 ? '+' : ''}${entry.dice.bonus}）` : ''}`
                          + ` = ${entry.dice.total}`
                        : '冇擲骰記錄'}</p>
                      <p>💰 而家金錢：${entry.money ?? 0}
                        {entry.budget != null ? ` · 預算 $${entry.budget}` : ''}</p>
                      <p>🎒 而家物品：{(entry.inventory || []).length
                        ? entry.inventory.map((inv) =>
                          `${inv.name}（${inv.place === 'home' ? '屋企' : '身上'}）`).join('、')
                        : '冇物品'}</p>
                      <p>🧳 活動時帶住：{(entry.broughtItems || []).length
                        ? entry.broughtItems.map((inv) => inv.name).join('、')
                        : '冇記錄（舊行動）'}</p>
                    </div>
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
                    <OutcomeEditor label="成功" outcome={reply.successOutcome}
                      loseOptions={entry.broughtItems || []}
                      loseLabel="只可揀活動時帶住"
                      onChange={(o) => setReply(entry.id, 'successOutcome', o)} />
                    <OutcomeEditor label="失敗" outcome={reply.failOutcome}
                      loseOptions={entry.broughtItems || []}
                      loseLabel="只可揀活動時帶住"
                      onChange={(o) => setReply(entry.id, 'failOutcome', o)} />
                    <button type="button" disabled={busy || !reply.main || !reply.action
                      || !outcomeValid(reply.successOutcome)
                      || !outcomeValid(reply.failOutcome)}
                      onClick={() => sendReply(entry)}>送出回覆</button>
                  </>)}

                  {entry.kind === 'chat' && (<>
                    <div className="counter-box">
                      <h4>技能檢定（DM 只可改技能）</h4>
                      <label>技能 skill
                        <select value={form.diceSkill || entry.dice?.skill || '遊說 Persuasion'}
                          onChange={(e) => setChatForm(entry.id, 'diceSkill', e.target.value)}>
                          {SKILLS.map((skill) => (
                            <option key={skill} value={skill}>{skill}</option>
                          ))}
                        </select>
                      </label>
                      <p className="fineprint">
                        {`d20 = ${entry.dice?.roll ?? '-'}（不可改）`}
                        {` · 加值 bonus = ${(() => {
                          const skill = form.diceSkill || entry.dice?.skill || '遊說 Persuasion'
                          const bonus = entry.skillBonuses?.[skill] ?? entry.dice?.bonus ?? 0
                          return `${bonus >= 0 ? '+' : ''}${bonus}`
                        })()}（跟技能，自動計）`}
                        {` · 總數 = ${(entry.dice?.roll || 0)
                          + (entry.skillBonuses?.[form.diceSkill || entry.dice?.skill || '遊說 Persuasion']
                            ?? entry.dice?.bonus ?? 0)}`}
                      </p>
                      <button type="button" className="ghost-btn" disabled={busy}
                        onClick={() => updateDice(entry)}>儲存技能</button>
                    </div>
                    <label>{entry.contact} 回覆 message
                      <textarea rows={3} value={form.message || ''}
                        onChange={(e) => setChatForm(entry.id, 'message', e.target.value)} />
                    </label>
                    {!entry.trade ? (
                      <button type="button" disabled={busy || !(form.message || '').trim()}
                        onClick={() => sendChatReply(entry, 'none')}>送出回覆</button>
                    ) : (<>
                      <div className="trade-actions">
                        <button type="button" disabled={busy}
                          onClick={() => setChatForm(entry.id, 'showAccept', !form.showAccept)}>
                          ✅ Accept 接受交易</button>
                        <button type="button" className="deny" disabled={busy}
                          onClick={() => sendChatReply(entry, 'deny')}>❌ Deny 拒絕交易</button>
                        <button type="button" className="counter" disabled={busy}
                          onClick={() => setChatForm(entry.id, 'showCounter', !form.showCounter)}>
                          🔁 Counter 反交易</button>
                      </div>
                      {form.showAccept && (
                        <div className="counter-box">
                          <h4>{entry.contact} 俾 {entry.author}</h4>
                          <label>俾金額 ${Number(form.giveMoney) || 0}
                            <input type="range" min="0" max="1000" step="1"
                              value={Number(form.giveMoney) || 0}
                              onChange={(e) => setChatForm(entry.id, 'giveMoney', e.target.value)} />
                          </label>
                          {giveItems.map((item, i) => (
                            <div key={i} className="give-item-row">
                              <label>俾物品 {i + 1} 名
                                <input value={item.name} placeholder="物品名"
                                  onChange={(e) => {
                                    const next = [...giveItems]
                                    next[i] = { ...next[i], name: e.target.value }
                                    setChatForm(entry.id, 'giveItems', next)
                                  }} />
                              </label>
                              <label>重量 kg
                                <input type="number" step="0.1" min="0" value={item.weight}
                                  placeholder="1"
                                  onChange={(e) => {
                                    const next = [...giveItems]
                                    next[i] = { ...next[i], weight: e.target.value }
                                    setChatForm(entry.id, 'giveItems', next)
                                  }} />
                              </label>
                            </div>
                          ))}
                          <button type="button" className="ghost-btn"
                            onClick={() => setChatForm(entry.id, 'giveItems',
                              [...giveItems, { name: '', weight: '' }])}>
                            ＋ 加一件物品</button>
                          <button type="button" disabled={busy}
                            onClick={() => sendChatReply(entry, 'accept')}>
                            確認接受 + 回覆</button>
                        </div>
                      )}
                      {form.showCounter && (
                        <div className="counter-box">
                          <h4>{entry.contact} 收到（由 {entry.author} 俾）</h4>
                          <div className="item-pills">
                            {(entry.inventory || []).map((item) => {
                              const picked = (form.receiveIds || []).includes(item.id)
                              return (
                                <button key={item.id} type="button"
                                  className={picked ? 'pill picked' : 'pill'}
                                  onClick={() => setChatForm(entry.id, 'receiveIds',
                                    picked
                                      ? (form.receiveIds || []).filter((id) => id !== item.id)
                                      : [...(form.receiveIds || []), item.id])}>
                                  {picked ? '✓ ' : ''}{item.name}
                                </button>
                              )
                            })}
                            {(entry.inventory || []).length === 0 && <span>玩家冇物品</span>}
                          </div>
                          <label>收金額 ${Number(form.receiveMoney) || 0} / ${entry.money}
                            <input type="range" min="0" max={entry.money || 0} step="1"
                              value={Number(form.receiveMoney) || 0}
                              onChange={(e) => setChatForm(entry.id, 'receiveMoney', e.target.value)} />
                          </label>
                          <h4>{entry.contact} 俾 {entry.author}</h4>
                          <label>俾金額 ${Number(form.giveMoney) || 0}
                            <input type="range" min="0" max="1000" step="1"
                              value={Number(form.giveMoney) || 0}
                              onChange={(e) => setChatForm(entry.id, 'giveMoney', e.target.value)} />
                          </label>
                          {giveItems.map((item, i) => (
                            <div key={i} className="give-item-row">
                              <label>俾物品 {i + 1} 名
                                <input value={item.name} placeholder="物品名"
                                  onChange={(e) => {
                                    const next = [...giveItems]
                                    next[i] = { ...next[i], name: e.target.value }
                                    setChatForm(entry.id, 'giveItems', next)
                                  }} />
                              </label>
                              <label>重量 kg
                                <input type="number" step="0.1" min="0" value={item.weight}
                                  placeholder="1"
                                  onChange={(e) => {
                                    const next = [...giveItems]
                                    next[i] = { ...next[i], weight: e.target.value }
                                    setChatForm(entry.id, 'giveItems', next)
                                  }} />
                              </label>
                            </div>
                          ))}
                          <button type="button" className="ghost-btn"
                            onClick={() => setChatForm(entry.id, 'giveItems',
                              [...giveItems, { name: '', weight: '' }])}>
                            ＋ 加一件物品</button>
                          <button type="button" disabled={busy}
                            onClick={() => sendChatReply(entry, 'counter')}>
                            送出反交易 + 回覆</button>
                        </div>
                      )}
                    </>)}
                  </>)}
                </div>
              )
            })}
          </>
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
