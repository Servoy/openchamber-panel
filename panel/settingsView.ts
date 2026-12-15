/**
 * The "Plugin settings" view: one row per setting with a plain-language story.
 *
 * Pure DOM. File access and state live in main.ts; this only draws the form and
 * reports edits through the hooks.
 */
import { el, icon, ICON_ALERT, ICON_ARROW_LEFT } from './ui'
import { parseSetting, SETTING_GROUPS, type SettingDef } from './settings'

export type DraftValue = string | boolean

export interface SettingsState {
  /** Absolute-ish path of the kiro.json being edited, shown to the reader. */
  path: string
  loading: boolean
  loadError?: string
  /** What the form started from; a field counts as changed when its draft differs. */
  initial: Record<string, DraftValue>
  draft: Record<string, DraftValue>
  saving: boolean
  saveError?: string
  /** Set after a successful save: how many settings were written. */
  savedCount?: number
}

export interface SettingsHooks {
  onBack: () => void
  onSave: () => void
  onReset: () => void
}

/** Number of fields whose draft differs from the loaded value. */
export function changedKeys(state: SettingsState): string[] {
  return Object.keys(state.draft).filter((k) => state.draft[k] !== state.initial[k])
}

/** The first validation error among changed text fields, or null. */
export function firstError(state: SettingsState): string | null {
  for (const group of SETTING_GROUPS) {
    for (const def of group.settings) {
      if (def.kind === 'bool' || state.draft[def.key] === state.initial[def.key]) continue
      const result = parseSetting(def, String(state.draft[def.key] ?? ''))
      if ('error' in result) return `${def.label}: ${result.error}`
    }
  }
  return null
}

/**
 * Draw the settings view.
 *
 * @param parent column to draw into
 * @param state current form state (mutated as the reader types)
 * @param hooks back / save / discard callbacks
 */
export function renderSettings(parent: HTMLElement, state: SettingsState, hooks: SettingsHooks): void {
  const back = parent.appendChild(el('button', 'back'))
  back.setAttribute('type', 'button')
  back.appendChild(icon(ICON_ARROW_LEFT, 0.9))
  back.appendChild(el('span', undefined, 'Back to usage'))
  back.addEventListener('click', hooks.onBack)

  const head = parent.appendChild(el('section', 'sec'))
  head.appendChild(el('div', 'sec-title', 'Plugin settings'))
  head.appendChild(el('div', 'mono xs subtle d-path', state.path))

  const notice = head.appendChild(el('div', 'set-notice'))
  notice.appendChild(icon(ICON_ALERT, 0.95))
  notice.appendChild(
    el('span', 'xs', 'The plugin reads these once, when OpenCode starts. A saved change only takes effect after you restart OpenCode.')
  )

  if (state.loading) {
    head.appendChild(el('div', 'xs muted', 'Reading kiro.json…'))
    return
  }
  if (state.loadError) {
    head.appendChild(el('div', 'set-error', state.loadError))
    return
  }

  const status = parent.appendChild(el('div', 'set-status'))
  const saveBtn = el('button', 'set-save', 'Save') as HTMLButtonElement
  saveBtn.setAttribute('type', 'button')
  const discardBtn = el('button', 'linkbtn', 'Discard changes') as HTMLButtonElement
  discardBtn.setAttribute('type', 'button')
  const summary = el('span', 'xs muted')
  const problem = el('span', 'xs set-error-text')

  /** Update the save bar from the current draft, without redrawing the form. */
  const refreshBar = () => {
    const changed = changedKeys(state).length
    const error = firstError(state)
    summary.textContent = changed ? `${changed} unsaved change${changed === 1 ? '' : 's'}` : 'No changes'
    problem.textContent = error ?? ''
    saveBtn.disabled = state.saving || changed === 0 || error != null
    discardBtn.disabled = changed === 0
  }

  for (const group of SETTING_GROUPS) {
    const sec = parent.appendChild(el('section', 'sec'))
    sec.appendChild(el('div', 'sec-title', group.title))
    for (const def of group.settings) sec.appendChild(settingRow(def, state, refreshBar))
  }

  status.appendChild(summary)
  status.appendChild(problem)
  if (state.saveError) status.appendChild(el('span', 'xs set-error-text', state.saveError))
  if (state.savedCount) {
    status.appendChild(
      el('span', 'xs set-saved', `Saved ${state.savedCount} setting${state.savedCount === 1 ? '' : 's'}. Restart OpenCode to apply.`)
    )
  }
  const actions = status.appendChild(el('span', 'set-actions'))
  actions.appendChild(discardBtn)
  actions.appendChild(saveBtn)
  saveBtn.addEventListener('click', hooks.onSave)
  discardBtn.addEventListener('click', hooks.onReset)
  refreshBar()
}

function settingRow(def: SettingDef, state: SettingsState, refreshBar: () => void): HTMLElement {
  const row = el('div', 'set-row')
  const id = `set-${def.key}`

  const top = row.appendChild(el('div', 'set-top'))
  const label = top.appendChild(el('label', 'set-label', def.label))
  label.setAttribute('for', id)
  top.appendChild(el('span', 'mono xs subtle', def.key))

  const control = row.appendChild(el('div', 'set-control'))
  const err = el('div', 'xs set-error-text')

  /** Store the draft, mark the row as changed and re-validate this field. */
  const update = (value: DraftValue) => {
    state.draft[def.key] = value
    state.savedCount = undefined
    row.classList.toggle('changed', value !== state.initial[def.key])
    if (def.kind !== 'bool' && value !== state.initial[def.key]) {
      const result = parseSetting(def, String(value))
      err.textContent = 'error' in result ? result.error : ''
    } else {
      err.textContent = ''
    }
    refreshBar()
  }

  const current = state.draft[def.key]
  if (def.kind === 'bool') {
    const input = control.appendChild(el('input', 'set-check')) as HTMLInputElement
    input.type = 'checkbox'
    input.id = id
    input.checked = current === true
    input.addEventListener('change', () => update(input.checked))
    control.appendChild(el('span', 'xs muted', input.checked ? 'on' : 'off'))
    input.addEventListener('change', () => {
      ;(control.lastChild as HTMLElement).textContent = input.checked ? 'on' : 'off'
    })
  } else if (def.kind === 'select') {
    const select = control.appendChild(el('select', 'set-input')) as HTMLSelectElement
    select.id = id
    for (const option of def.options ?? []) {
      const o = select.appendChild(el('option', undefined, option)) as HTMLOptionElement
      o.value = option
    }
    select.value = String(current ?? def.defaultText)
    select.addEventListener('change', () => update(select.value))
  } else if (def.kind === 'json') {
    const area = control.appendChild(el('textarea', 'set-input set-area')) as HTMLTextAreaElement
    area.id = id
    area.rows = 6
    area.spellcheck = false
    area.value = String(current ?? '')
    area.addEventListener('input', () => update(area.value))
  } else {
    const input = control.appendChild(el('input', 'set-input set-num')) as HTMLInputElement
    input.id = id
    input.type = 'text'
    input.inputMode = 'numeric'
    input.autocomplete = 'off'
    input.value = String(current ?? '')
    input.placeholder = def.defaultText
    input.addEventListener('input', () => update(input.value.trim()))
    if (def.unit) control.appendChild(el('span', 'xs muted', def.unit))
  }

  control.appendChild(el('span', 'xs subtle set-default', `default ${def.defaultText}`))
  row.appendChild(err)
  row.appendChild(el('div', 'set-story', def.story))
  row.classList.toggle('changed', current !== state.initial[def.key])
  return row
}
