// Not in index.ts: the Workers runtime refuses an entry file that exports anything but handlers and classes.
export const MAX_BODY = 400_000
/** A copy nobody has written to for this long deletes itself. */
export const KEEP_MS = 400 * 86_400_000
