import { useState } from 'react'
import { dismissUpdate, applyUpdate, isHintDismissed, rememberHintDismissed, shouldShowInstallHint, useUpdateReady } from '../lib/pwa'

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function installHintVisible(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return shouldShowInstallHint(
    {
      userAgent: nav.userAgent,
      platform: nav.platform,
      maxTouchPoints: nav.maxTouchPoints,
      standalone: nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true,
    },
    isHintDismissed(storage()),
  )
}

/** Fixed-position notices: "update available" (any browser) and the iOS Safari install hint. */
export function PwaPrompts() {
  const ready = useUpdateReady()
  const [hint, setHint] = useState(installHintVisible)
  return (
    <div className="pwa-toasts">
      {/* the live region stays mounted so screen readers announce the toast when it appears */}
      <div role="status" aria-live="polite">
        {ready && (
          <div className="pwa-toast">
            <p>
              <strong>Update available.</strong> Reload to get the latest version of Knotical.
            </p>
            <div className="pwa-toast-actions">
              <button className="btn" onClick={applyUpdate}>
                Reload
              </button>
              <button className="btn-ghost" onClick={dismissUpdate}>
                Later
              </button>
            </div>
          </div>
        )}
      </div>
      {hint && (
        <aside className="pwa-toast" aria-label="Install Knotical">
          <p>
            <strong>Use Knotical offline on the boat.</strong> Tap Share{' '}
            <span aria-hidden>⎙</span> then <em>Add to Home Screen</em>.
          </p>
          <div className="pwa-toast-actions">
            <button
              className="btn-ghost"
              onClick={() => {
                rememberHintDismissed(storage())
                setHint(false)
              }}
            >
              Got it
            </button>
          </div>
        </aside>
      )}
    </div>
  )
}
