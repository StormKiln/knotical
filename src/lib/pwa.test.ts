import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyPendingUpdate, applyUpdate, dismissUpdate, isHintDismissed, markUpdateReady, rememberHintDismissed, resetPwaState, shouldShowInstallHint, type HintEnv } from './pwa'

afterEach(resetPwaState)

describe('update flow', () => {
  it('does nothing until a new version is waiting', () => {
    expect(applyUpdate()).toBe(false)
    expect(applyPendingUpdate()).toBe(false)
  })

  it('applies the waiting version with a page reload', () => {
    const apply = vi.fn().mockResolvedValue(undefined)
    markUpdateReady(apply)
    expect(applyPendingUpdate()).toBe(true)
    expect(apply).toHaveBeenCalledWith(true)
  })

  it('leaves a dismissed update to the next load rather than the stale-chunk fallback', () => {
    const apply = vi.fn().mockResolvedValue(undefined)
    markUpdateReady(apply)
    dismissUpdate()
    expect(applyPendingUpdate()).toBe(false)
    expect(apply).not.toHaveBeenCalled()
  })
})

const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const env = (o: Partial<HintEnv> = {}): HintEnv => ({ userAgent: SAFARI, standalone: false, ...o })

describe('iOS install hint', () => {
  it('shows in iPhone Safari', () => expect(shouldShowInstallHint(env(), false)).toBe(true))
  it('shows in iPad Safari that reports as a Mac', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
    expect(shouldShowInstallHint(env({ userAgent: ua, platform: 'MacIntel', maxTouchPoints: 5 }), false)).toBe(true)
  })
  it('stays hidden on a desktop Mac', () => {
    const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
    expect(shouldShowInstallHint(env({ userAgent: ua, platform: 'MacIntel', maxTouchPoints: 0 }), false)).toBe(false)
  })
  it('stays hidden in other iOS browsers, once installed, and once dismissed', () => {
    expect(shouldShowInstallHint(env({ userAgent: SAFARI.replace('Version/18.0', 'CriOS/130') }), false)).toBe(false)
    expect(shouldShowInstallHint(env({ standalone: true }), false)).toBe(false)
    expect(shouldShowInstallHint(env(), true)).toBe(false)
  })
  it('remembers dismissal, and survives blocked storage', () => {
    const data = new Map<string, string>()
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
    expect(isHintDismissed(store)).toBe(false)
    rememberHintDismissed(store)
    expect(isHintDismissed(store)).toBe(true)
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(isHintDismissed(blocked)).toBe(false)
    expect(() => rememberHintDismissed(blocked)).not.toThrow()
  })
})
