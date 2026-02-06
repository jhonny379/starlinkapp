const qs = sel => document.querySelector(sel)
const connectBtn = qs('#connectBtn')
const overlay = qs('#overlay')
const statusText = qs('#statusText')
const barFill = qs('#barFill')
const starsCanvas = qs('#starsCanvas')
const netNameEl = qs('#netName')
const netStatusEl = qs('#netStatus')
const dlValEl = qs('#dlVal')
const ulValEl = qs('#ulVal')
const pingValEl = qs('#pingVal')
const jitterValEl = qs('#jitterVal')
const lossValEl = qs('#lossVal')
const signalValEl = qs('#signalVal')
const dlBarEl = qs('#dlBar')
const ulBarEl = qs('#ulBar')
const qualityBadgeEl = qs('#qualityBadge')
const logListEl = qs('#logList')
const srvHostEl = qs('#srvHost')
const srvIPEl = qs('#srvIP')
const srvASNEl = qs('#srvASN')
const srvGWEl = qs('#srvGW')
const srvTLSEl = qs('#srvTLS')
const srvALPNEl = qs('#srvALPN')
const srvRegionEl = qs('#srvRegion')
const srvPOPEl = qs('#srvPOP')
const progressBarEl = qs('#progressBar')

let isConnecting = false
let stopStars = null
let stopParallax = null

function showOverlay() {
  overlay.classList.add('show')
  overlay.setAttribute('aria-hidden', 'false')
}
function setStatus(text) {
  statusText.textContent = text
}
function setProgress(p) {
  barFill.style.width = `${Math.max(0, Math.min(100, p))}%`
  if (progressBarEl) progressBarEl.setAttribute('aria-valuenow', String(Math.max(0, Math.min(100, p))))
}

function enableParallax() {
  const onMove = e => {
    const rect = overlay.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    const tx = (x - 0.5) * 10
    const ty = (y - 0.5) * 8
    overlay.style.setProperty('--tx', `${tx}px`)
    overlay.style.setProperty('--ty', `${ty}px`)
  }
  window.addEventListener('mousemove', onMove, { passive: true })
  return () => window.removeEventListener('mousemove', onMove)
}

function startStars() {
  if (!starsCanvas) return null
  const ctx = starsCanvas.getContext('2d')
  const resize = () => {
    starsCanvas.width = overlay.clientWidth
    starsCanvas.height = overlay.clientHeight
  }
  resize()
  const stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * starsCanvas.width,
    y: Math.random() * starsCanvas.height,
    r: Math.random() * 1.6 + 0.4,
    vx: (Math.random() - 0.5) * 0.12,
    vy: (Math.random() - 0.5) * 0.12,
    tw: Math.random() * 120 + 40
  }))
  let running = true
  const draw = () => {
    if (!running) return
    ctx.clearRect(0, 0, starsCanvas.width, starsCanvas.height)
    for (const s of stars) {
      s.x += s.vx
      s.y += s.vy
      if (s.x < 0) s.x = starsCanvas.width
      if (s.x > starsCanvas.width) s.x = 0
      if (s.y < 0) s.y = starsCanvas.height
      if (s.y > starsCanvas.height) s.y = 0
      const t = (Date.now() % (s.tw * 2)) / (s.tw * 2)
      const a = 0.5 + Math.sin(t * Math.PI * 2) * 0.3
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(180,220,255,${a})`
      ctx.fill()
    }
    requestAnimationFrame(draw)
  }
  window.addEventListener('resize', resize)
  draw()
  return () => { running = false; window.removeEventListener('resize', resize) }
}

function easeOutQuad(x) {
  return 1 - (1 - x) * (1 - x)
}

function updateMetrics(pct) {
  const t = easeOutQuad(pct / 100)
  const dl = Math.round(80 + t * (520 - 80) + Math.sin(Date.now() / 700) * 3)
  const ul = Math.round(20 + t * (95 - 20) + Math.sin(Date.now() / 900) * 2)
  const ping = Math.max(6, Math.round(18 - t * 9 + Math.sin(Date.now() / 800)))
  const jitter = Math.max(1, Math.round(6 - t * 4 + Math.sin(Date.now() / 600)))
  const loss = Math.max(0, Math.round(2 - t * 2))
  const signal = Math.round(20 + t * (38 - 20))
  if (dlValEl) dlValEl.textContent = dl
  if (ulValEl) ulValEl.textContent = ul
  if (pingValEl) pingValEl.textContent = ping
  if (jitterValEl) jitterValEl.textContent = jitter
  if (lossValEl) lossValEl.textContent = loss
  if (signalValEl) signalValEl.textContent = signal
  if (dlBarEl) dlBarEl.style.width = `${Math.min(100, (dl / 520) * 100)}%`
  if (ulBarEl) ulBarEl.style.width = `${Math.min(100, (ul / 95) * 100)}%`
  if (qualityBadgeEl) {
    const q = t > 0.85 ? 'Excelente' : t > 0.6 ? 'Ótima' : t > 0.35 ? 'Boa' : 'Inicial'
    qualityBadgeEl.textContent = `Qualidade: ${q}`
  }
}

function ts() {
  const d = new Date()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

function appendLog(msg, level = 'info') {
  if (!logListEl) return
  const row = document.createElement('div')
  row.className = `log-row ${level}`
  const tsEl = document.createElement('span')
  tsEl.className = 'ts'
  tsEl.textContent = ts()
  const msgEl = document.createElement('span')
  msgEl.className = 'msg'
  msgEl.textContent = msg
  row.appendChild(tsEl)
  row.appendChild(msgEl)
  logListEl.appendChild(row)
  logListEl.scrollTop = logListEl.scrollHeight
}

function randIP() {
  return `${18}.${Math.floor(Math.random()*220)}.${Math.floor(Math.random()*254)}.${Math.floor(Math.random()*254)}`
}

function setupServerDetails() {
  const ip = randIP()
  const asn = `AS${Math.floor(10000 + Math.random()*5000)}`
  const gw = `10.0.0.${Math.floor(1 + Math.random()*10)}`
  const tls = 'TLS 1.3 • AES-256-GCM • X25519'
  const alpn = 'h2'
  const regions = ['BR-SP', 'BR-RJ', 'US-CA', 'US-NY', 'EU-DE', 'EU-NL', 'AU-NSW']
  const pops = ['POP-01', 'POP-02', 'POP-03', 'POP-04']
  const region = regions[Math.floor(Math.random()*regions.length)]
  const pop = pops[Math.floor(Math.random()*pops.length)]
  if (srvIPEl) srvIPEl.textContent = ip
  if (srvASNEl) srvASNEl.textContent = asn
  if (srvGWEl) srvGWEl.textContent = gw
  if (srvTLSEl) srvTLSEl.textContent = tls
  if (srvALPNEl) srvALPNEl.textContent = alpn
  if (srvRegionEl) srvRegionEl.textContent = region
  if (srvPOPEl) srvPOPEl.textContent = pop
}

const PHASES = [
  { pct: 0,   text: 'Iniciando conexão' },
  { pct: 10,  text: 'Preparando link' },
  { pct: 25,  text: 'Sincronizando satélites' },
  { pct: 40,  text: 'Verificando latência' },
  { pct: 55,  text: 'Configurando rede' },
  { pct: 70,  text: 'Estabilizando conexão' },
  { pct: 85,  text: 'Finalizando' },
]

const HANDSHAKE = [
  { pct: 2,  level: 'info',    msg: 'Resolvendo DNS para api.starlink.com' },
  { pct: 5,  level: 'success', msg: 'DNS resolvido' },
  { pct: 8,  level: 'info',    msg: 'TCP: SYN → porta 443' },
  { pct: 9,  level: 'success', msg: 'TCP: SYN-ACK recebido' },
  { pct: 10, level: 'success', msg: 'TCP: conexão estabelecida' },
  { pct: 12, level: 'info',    msg: 'TLS 1.3: ClientHello' },
  { pct: 14, level: 'success', msg: 'TLS 1.3: ServerHello • AES-256-GCM' },
  { pct: 16, level: 'success', msg: 'Certificado válido • OCSP OK' },
  { pct: 18, level: 'success', msg: 'ALPN negociado: h2' },
  { pct: 20, level: 'success', msg: 'HTTP/2 SETTINGS negociados' },
  { pct: 22, level: 'success', msg: 'RTT: 9 ms • Jitter: 1 ms' },
  { pct: 28, level: 'info',    msg: 'Traceroute: 4 saltos até o servidor' },
  { pct: 35, level: 'success', msg: 'Handshake concluído • Iniciando transferência' },
]

function runLongSequence() {
  if (isConnecting) return
  isConnecting = true
  showOverlay()
  stopParallax = enableParallax()
  stopStars = startStars()
  setTimeout(() => overlay.classList.add('minimal'), 800)
  const start = Date.now()
  const cycleMs = 90000
  let lastPhaseIdx = 0
  let lastHandshakeIdx = -1
  let prevPct = 0
  setProgress(0)
  setStatus(PHASES[0].text)
  if (netNameEl) netNameEl.textContent = 'STARLINK ULTRA'
  if (netStatusEl) netStatusEl.textContent = 'Conectando...'
  setupServerDetails()
  appendLog('Inicializando módulo de conexão', 'info')

  const interval = setInterval(() => {
    const now = Date.now()
    const tCycle = (now - start) % cycleMs
    const t = tCycle / cycleMs
    const pct = Math.floor(t * 100)
    setProgress(pct)
    updateMetrics(pct)
    if (lastPhaseIdx < PHASES.length - 1 && pct >= PHASES[lastPhaseIdx + 1].pct) {
      lastPhaseIdx++
      setStatus(PHASES[lastPhaseIdx].text)
    }
    while (lastHandshakeIdx + 1 < HANDSHAKE.length && pct >= HANDSHAKE[lastHandshakeIdx + 1].pct) {
      lastHandshakeIdx++
      appendLog(HANDSHAKE[lastHandshakeIdx].msg, HANDSHAKE[lastHandshakeIdx].level)
      if (HANDSHAKE[lastHandshakeIdx].msg.startsWith('Traceroute')) {
        appendLog('1  10.0.0.1           1 ms', 'info')
        appendLog('2  100.64.1.1         3 ms', 'info')
        appendLog('3  203.0.113.2        6 ms', 'info')
        appendLog(`4  ${srvIPEl ? srvIPEl.textContent : '18.203.44.12'}        9 ms`, 'success')
      }
    }
    if (pct < prevPct) {
      lastPhaseIdx = 0
      lastHandshakeIdx = -1
      setStatus(PHASES[0].text)
      if (logListEl) logListEl.innerHTML = ''
      setupServerDetails()
      appendLog('Reiniciando ciclo de handshake', 'info')
    }
    prevPct = pct
  }, 1000)
}

connectBtn.addEventListener('click', () => {
  connectBtn.classList.add('hide')
  connectBtn.setAttribute('aria-disabled', 'true')
  setTimeout(() => { connectBtn.style.display = 'none' }, 320)
  runLongSequence()
})
