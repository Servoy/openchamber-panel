import { expect, test } from 'bun:test'
import { burnFor, creditsPerRequest } from '../panel/insights'

const split = (accountId: string, estCredits: number, requests: number) => ({
  accountId,
  estCredits,
  requests,
  firstUsed: 1,
  lastUsed: 2
})
const session = (id: string, accounts: ReturnType<typeof split>[]) =>
  ({ sessionId: id, firstUsed: 1, lastUsed: 2, estCredits: 999, requests: 999, accounts }) as never

test('credits per request ignores sessions served only by another account', () => {
  const file = {
    creditsSource: 'metered',
    sessions: [session('a', [split('A', 100, 100)]), session('b', [split('B', 30, 60)])]
  } as never
  expect(creditsPerRequest(file, 'B')).toEqual({ value: 0.5, measured: false })
})

test('burn fallback ignores sessions served only by another account', () => {
  const now = 10 * 86_400_000
  const mk = (accountId: string, credits: number) =>
    ({ sessionId: accountId, firstUsed: now - 1000, lastUsed: now - 500, estCredits: 999, requests: 1, accounts: [{ accountId, estCredits: credits, requests: 1, firstUsed: now - 1000, lastUsed: now - 500 }] }) as never
  const burn = burnFor({ id: 'B' } as never, [mk('A', 500), mk('B', 40)], undefined, now)
  expect(burn?.perDay).toBeCloseTo(40, 5)
})

import { defaultAccountId } from '../panel/insights'

test('opens on the account the active session used, else the most recent one', () => {
  const sess = (sessionId: string, accountId: string, lastUsed: number) =>
    ({ sessionId, accounts: [{ accountId, estCredits: 1, requests: 1, firstUsed: 1, lastUsed }] }) as never
  const file = {
    accounts: [{ id: 'A' }, { id: 'B' }],
    sessions: [sess('s1', 'A', 100), sess('s2', 'B', 200)]
  } as never
  expect(defaultAccountId(file, 's1')).toBe('A')
  expect(defaultAccountId(file, 'unknown')).toBe('B')
  expect(defaultAccountId(file, null)).toBe('B')
  expect(defaultAccountId({ accounts: [{ id: 'A' }], sessions: [sess('s2', 'gone', 5)] } as never, 's2')).toBeNull()
})
