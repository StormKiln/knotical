/** Whether this browser can draw WebGL; asked once and remembered. False in jsdom and where WebGL is off. */
let cached: boolean | undefined

export function hasWebGL(): boolean {
  if (cached !== undefined) return cached
  cached = false
  try {
    // jsdom has no WebGL at all: answer without touching canvas.getContext, which it doesn't implement
    if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') return false
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') ?? c.getContext('webgl')
    cached = !!gl
    // give the probe context back at once: browsers allow only a few live WebGL contexts per page
    ;(gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}
