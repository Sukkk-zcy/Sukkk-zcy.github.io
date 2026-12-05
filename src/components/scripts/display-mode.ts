export type DisplayMode = 'night' | 'day' | 'sunny'

export const MODES: DisplayMode[] = ['night', 'day', 'sunny']

const STORAGE_KEY = 'display-mode'

const MODE_COLOR: Record<DisplayMode, string> = {
  night: '#0a0a0a',
  day: '#f5f0eb',
  sunny: '#f8f4ec'
}

function isMode(value: unknown): value is DisplayMode {
  return value === 'night' || value === 'day' || value === 'sunny'
}

export function readStoredMode(): DisplayMode | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isMode(stored)) return stored
  } catch {
    /* 隐私模式下 localStorage 可能抛错，忽略即可 */
  }
  return null
}

export function currentMode(): DisplayMode {
  const root = document.documentElement
  if (root.classList.contains('dark')) return 'night'
  if (root.classList.contains('sunny')) return 'sunny'
  return 'day'
}

export function applyMode(mode: DisplayMode) {
  const root = document.documentElement
  root.classList.toggle('dark', mode === 'night')
  root.classList.toggle('sunny', mode === 'sunny')
  root.dataset.mode = mode
  root.setAttribute('data-theme', mode === 'night' ? 'dark' : 'light')

  const themeColor = document.querySelector('meta[name="theme-color"]')
  themeColor?.setAttribute('content', MODE_COLOR[mode])

  document.querySelectorAll<HTMLElement>('[data-mode-dot]').forEach((dot) => {
    const active = dot.dataset.modeDot === mode
    dot.classList.toggle('is-active', active)
    dot.setAttribute('aria-pressed', String(active))
  })
}

export function setMode(mode: DisplayMode) {
  applyMode(mode)
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    /* 存不下也不影响当前页面 */
  }
}

export function cycleMode() {
  const index = MODES.indexOf(currentMode())
  setMode(MODES[(index + 1) % MODES.length])
}

export function applyStoredMode() {
  const stored = readStoredMode()
  applyMode(stored ?? currentMode())
}

/** D / N / S 快捷键，和参考站一致。输入框内不触发。 */
export function initModeShortcuts() {
  if (document.documentElement.dataset.modeShortcuts === 'true') return
  document.documentElement.dataset.modeShortcuts = 'true'

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const target = event.target as HTMLElement | null
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
    if (target?.isContentEditable) return

    const key = event.key.toLowerCase()
    if (key === 'n') setMode('night')
    else if (key === 'd') setMode('day')
    else if (key === 's') setMode('sunny')
    else return

    event.preventDefault()
  })
}
