import { ref } from 'vue'

/**
 * Звук игры: эффекты и музыка (public/sounds/*.mp3).
 * Web Audio, а не <audio>: эффекты играют без задержки и могут накладываться,
 * музыка зацикливается без щелчка. Звук включается после первого клика или
 * нажатия клавиши (так требуют браузеры). Выключатель запоминается.
 */
const BASE = '/sounds/'
const SFX = [
  'ui-hover', 'ui-select', 'ui-locked', 'type', 'hint',
  'correct', 'error', 'time-plus', 'time-minus', 'tick', 'cracks',
  'phase2-appear',
  'victory', 'defeat', 'mask-restore',
]
const MUSIC_VOLUME = 0.32
const SFX_VOLUME = 0.7
const STORAGE_KEY = 'debug-protocol:muted'

const readMuted = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

const muted = ref(readMuted())

let ctx = null
let master = null
let sfxBus = null
let musicBus = null
const buffers = new Map() // name -> Promise<AudioBuffer|null>
let currentMusic = { name: null, source: null, gain: null }
let wantedMusic = null

function ensureContext() {
  if (ctx) return ctx
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted.value ? 0 : 1
  master.connect(ctx.destination)
  sfxBus = ctx.createGain()
  sfxBus.gain.value = SFX_VOLUME
  sfxBus.connect(master)
  musicBus = ctx.createGain()
  musicBus.gain.value = MUSIC_VOLUME
  musicBus.connect(master)
  return ctx
}

function load(name) {
  if (!buffers.has(name)) {
    const p = fetch(BASE + name + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((data) => (data && ensureContext() ? ctx.decodeAudioData(data) : null))
      .catch(() => null)
    buffers.set(name, p)
  }
  return buffers.get(name)
}

/** Первое касание/клик/клавиша — «будим» звук и подгружаем эффекты. */
function unlock() {
  if (!ensureContext()) return
  if (ctx.state === 'suspended') ctx.resume()
  SFX.forEach(load)
  if (wantedMusic && currentMusic.name !== wantedMusic) startMusic(wantedMusic)
}

/** Эффект. rate — скорость (меняет и высоту), volume — 0..1. */
async function play(name, { volume = 1, rate = 1 } = {}) {
  if (muted.value || !ctx || ctx.state !== 'running') return
  const buf = await load(name)
  if (!buf) return
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.playbackRate.value = rate
  const g = ctx.createGain()
  g.gain.value = volume
  src.connect(g).connect(sfxBus)
  src.start()
}

async function startMusic(name) {
  if (!ctx) return
  const buf = await load(name)
  if (!buf || wantedMusic !== name || currentMusic.name === name) return
  stopMusic(0.8)
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, ctx.currentTime)
  g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1)
  src.connect(g).connect(musicBus)
  src.start()
  currentMusic = { name, source: src, gain: g }
}

function stopMusic(fade = 0.6) {
  const { source, gain } = currentMusic
  currentMusic = { name: null, source: null, gain: null }
  if (!source || !ctx) return
  gain.gain.cancelScheduledValues(ctx.currentTime)
  gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + fade)
  source.stop(ctx.currentTime + fade + 0.05)
}

/** Какая музыка должна играть: имя петли или null (тишина). */
function music(name) {
  wantedMusic = name
  if (!name) return stopMusic()
  if (ctx && ctx.state === 'running') startMusic(name)
}

function setMuted(value) {
  muted.value = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? '1' : '0')
  } catch {
    /* приватный режим — живёт до перезагрузки */
  }
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05)
}

let listening = false
/** Подключить «разблокировку» звука по первому действию игрока (вызывается один раз в App). */
function installUnlock() {
  if (listening || typeof window === 'undefined') return
  listening = true
  const once = () => unlock()
  window.addEventListener('pointerdown', once, { passive: true })
  window.addEventListener('keydown', once)
}

export function useSound() {
  return {
    muted,
    play,
    music,
    setMuted,
    toggleMuted: () => setMuted(!muted.value),
    installUnlock,
  }
}
