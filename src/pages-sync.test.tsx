// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.stubEnv('VITE_SYNC_URL', 'https://sync.test')
vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'x')
const { default: App } = await import('./App')
const { setLink } = await import('./lib/syncLink')

beforeAll(async () => {
  // no section may still be loading when the tests end (see InstructorQuestions.test.tsx)
  await Promise.all([import('./content/sectionsA'), import('./content/sectionsB'), import('./content/sectionsC'), import('./content/sectionsD'), import('./content/sectionsE')])
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
  // "already have the latest" for every exchange
  vi.stubGlobal('fetch', async () => new Response(null, { status: 204 }))
})
beforeEach(() => setLink(undefined, 'idle'))
afterEach(cleanup)

const header = () => within(document.querySelector('.topbar') as HTMLElement)
const wait = { timeout: 10_000 }

describe('signing in', () => {
  it('is offered in the header of every page, and leads to one clear button', async () => {
    window.location.hash = '#/exam'
    render(<App />)
    await userEvent.click(header().getByRole('link', { name: 'Sign in' }))
    await screen.findByRole('heading', { level: 1, name: 'Sign in' }, wait)
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeTruthy()
    expect(screen.getByText('Use a sync code instead').closest('details')!.open).toBe(false)
  })
  it('is offered on the home page too', async () => {
    window.location.hash = '#/'
    render(<App />)
    expect(screen.getAllByRole('link', { name: 'Sign in' })).toHaveLength(2)
  })
  it('once signed in, the header shows the account, where you can sign out', async () => {
    setLink({ code: '0'.repeat(20), rev: 1, google: true }, 'idle')
    window.location.hash = '#/'
    render(<App />)
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
    await userEvent.click(header().getByRole('link', { name: /your account/i }))
    await screen.findByRole('heading', { level: 2, name: 'Signed in with Google' }, wait)
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(screen.getByText(/signed out\. Your progress is still on this device/)).toBeTruthy()
    expect(header().getByRole('link', { name: 'Sign in' })).toBeTruthy()
  })
})

describe("Google's answer", () => {
  it('survives a first render that React throws away, and is then used once', async () => {
    const { catchGoogleReply, clearGoogleReply, googleReply } = await import('./lib/googleReply')
    window.location.hash = '#state=s&error=access_denied'
    catchGoogleReply()
    expect(window.location.hash).toBe('#/sync')
    expect(googleReply()?.get('state')).toBe('s')
    expect(googleReply()?.get('state')).toBe('s')
    render(<App />)
    expect((await screen.findByRole('alert', undefined, wait)).textContent).toMatch(/sign-in/)
    expect(googleReply()).toBeUndefined()
    clearGoogleReply()
  })
})
