/**
 * The `kiro.json` settings the panel can edit, with what each one does.
 *
 * Source of truth for names, defaults and meaning is the plugin README
 * (@servoy/opencode-kiro-auth, "Configuration Options"). `api_key` and the
 * `idc_*` keys are deliberately absent: a secret and account setup never pass
 * through the panel. Unknown keys in the file are always preserved on save.
 */

export type SettingKind = 'select' | 'number' | 'bool' | 'json'

export interface SettingDef {
  key: string
  label: string
  kind: SettingKind
  /** Why you would change it and what happens, in a few plain sentences. */
  story: string
  /** The plugin default, shown as a hint. */
  defaultText: string
  options?: string[]
  /** Smallest allowed value for a number (0 where the plugin allows "off"). */
  min?: number
  unit?: string
}

export interface SettingGroup {
  title: string
  settings: SettingDef[]
}

export const SETTING_GROUPS: SettingGroup[] = [
  {
    title: 'Accounts and region',
    settings: [
      {
        key: 'account_selection_strategy',
        label: 'Account selection',
        kind: 'select',
        options: ['lowest-usage', 'sticky', 'round-robin'],
        defaultText: 'lowest-usage',
        story:
          'Which account serves a new session. lowest-usage picks the account with the most credits left, round-robin rotates, sticky keeps the first one. A session stays on whichever account answered first, so this only affects new sessions.'
      },
      {
        key: 'default_region',
        label: 'Default region',
        kind: 'select',
        options: ['us-east-1', 'eu-central-1'],
        defaultText: 'us-east-1',
        story:
          'Region for accounts that do not name one. Only us-east-1 and eu-central-1 host Kiro; anything else is replaced by us-east-1. This is not the Identity Center region, which can be anywhere.'
      },
      {
        key: 'auto_sync_kiro_cli',
        label: 'Import accounts from Kiro CLI',
        kind: 'bool',
        defaultText: 'on',
        story:
          'Imports the accounts you already signed in with `kiro-cli login` and keeps them in sync on startup. Turn it off when you manage accounts only through `opencode auth login`.'
      }
    ]
  },
  {
    title: 'Retries and timeouts',
    settings: [
      {
        key: 'rate_limit_retry_delay_ms',
        label: 'Wait after a 429',
        kind: 'number',
        min: 0,
        unit: 'ms',
        defaultText: '5000',
        story: 'How long to wait after Kiro says "too many requests" before trying again.'
      },
      {
        key: 'rate_limit_max_retries',
        label: 'Retries after a 429',
        kind: 'number',
        min: 0,
        defaultText: '3',
        story: 'How many times the plugin retries after a rate limit before the error is shown to you.'
      },
      {
        key: 'max_request_iterations',
        label: 'Attempts per request',
        kind: 'number',
        min: 1,
        defaultText: '20',
        story:
          'Upper bound on attempts within one request: account switches, token refreshes and retries together. It is not the number of agent steps, only the guard against a request that never settles.'
      },
      {
        key: 'request_timeout_ms',
        label: 'Time to first answer',
        kind: 'number',
        min: 1,
        unit: 'ms',
        defaultText: '300000',
        story:
          'How long Kiro may take to start answering, and how long one request keeps being retried. Once the answer streams it is not limited. Long conversations are slow to start: a 300k-token history took 77 seconds.'
      },
      {
        key: 'stream_idle_timeout_ms',
        label: 'Silence while streaming',
        kind: 'number',
        min: 0,
        unit: 'ms',
        defaultText: '120000',
        story:
          'How long Kiro may stay silent between two events of an answer that is already streaming. Stops a stream that dies mid-answer from hanging forever. 0 turns the watchdog off.'
      },
      {
        key: 'token_expiry_buffer_ms',
        label: 'Refresh token early by',
        kind: 'number',
        min: 0,
        unit: 'ms',
        defaultText: '300000',
        story: 'Refresh a token this long before it expires, so it never runs out in the middle of an answer.'
      }
    ]
  },
  {
    title: 'Models and requests',
    settings: [
      {
        key: 'max_payload_bytes',
        label: 'Largest request',
        kind: 'number',
        min: 1,
        unit: 'bytes',
        defaultText: '5000000',
        story:
          'Above this size a conversation is handed to OpenCode to compact, and trimmed by the plugin if it still does not fit. Kiro rejects requests above roughly 5.9 MB, so keep this below that.'
      },
      {
        key: 'image_carry_forward',
        label: 'Keep images in context',
        kind: 'bool',
        defaultText: 'on',
        story:
          'Repeats an image on later turns of the conversation it arrived in. Without it the model loses sight of the image after the first answer. Costs more input per turn.'
      },
      {
        key: 'web_search_enabled',
        label: 'Web search tool',
        kind: 'bool',
        defaultText: 'on',
        story: "Offers Kiro's own web_search tool to the model."
      }
    ]
  },
  {
    title: 'Usage and display',
    settings: [
      {
        key: 'usage_tracking_enabled',
        label: 'Track quota',
        kind: 'bool',
        defaultText: 'on',
        story:
          'Tracks your quota and warns as it runs out. This also feeds this panel: with it off the snapshot stops updating.'
      },
      {
        key: 'usage_sync_max_retries',
        label: 'Quota read retries',
        kind: 'number',
        min: 0,
        defaultText: '3',
        story: 'Attempts to read your quota. When all fail, the last known percentage stays in place.'
      },
      {
        key: 'show_usage_in_model_name',
        label: 'Quota in model name',
        kind: 'bool',
        defaultText: 'on',
        story:
          'Appends the account quota to every model name. It is the one place OpenCode renders for a provider in all its clients.'
      }
    ]
  },
  {
    title: 'Debugging',
    settings: [
      {
        key: 'trace',
        label: 'Trace',
        kind: 'bool',
        defaultText: 'off',
        story: 'Logs what each request carries and where its time went. Usually enough to find a slow or failing request.'
      },
      {
        key: 'enable_log_api_request',
        label: 'Log full bodies',
        kind: 'bool',
        defaultText: 'off',
        story:
          'Logs complete request and response bodies. Heavy, and the log can contain your conversation, so prefer Trace first.'
      }
    ]
  }
]

/** Every key the panel may write. Anything else in kiro.json is left untouched. */
export const EDITABLE_KEYS = new Set(SETTING_GROUPS.flatMap((g) => g.settings.map((s) => s.key)))

/**
 * Turn the text of one field into the value to store.
 *
 * @param def the setting
 * @param raw text of the field (booleans are handled by the caller)
 * @returns the value, or an error message to show next to the field
 */
export function parseSetting(def: SettingDef, raw: string): { value: unknown } | { error: string } {
  if (def.kind === 'number') {
    const text = raw.trim()
    if (!/^\d+$/.test(text)) return { error: 'Whole number, 0 or higher.' }
    const n = Number(text)
    if (!Number.isSafeInteger(n)) return { error: 'Number is too large.' }
    if (n < (def.min ?? 0)) return { error: `Minimum is ${def.min ?? 0}.` }
    return { value: n }
  }
  if (def.kind === 'json') {
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (e) {
      return { error: `Not valid JSON: ${(e as Error).message}` }
    }
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'Must be an object: {"model": ["fallback", …]}.' }
    }
    for (const [model, chain] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(chain) || chain.some((m) => typeof m !== 'string')) {
        return { error: `"${model}" must map to a list of model ids.` }
      }
    }
    return { value: parsed }
  }
  if (def.kind === 'select') {
    if (!def.options?.includes(raw)) return { error: 'Pick one of the options.' }
    return { value: raw }
  }
  return { value: raw }
}
