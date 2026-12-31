/** An in-memory stand-in for the Durable Object platform, for tests (here and in the app's sync tests). */
import { Box, type Env } from './index'

export const ID = 'a'.repeat(64)

export function fakeEnv(origin: string) {
  const stores = new Map<string, Map<string, unknown>>()
  const boxes = new Map<string, Box>()
  const queue = new Map<string, Promise<unknown>>()
  const make = (id: string) => {
    const mem = new Map<string, unknown>()
    stores.set(id, mem)
    return new Box({
      storage: {
        get: async <T,>(k: string) => mem.get(k) as T | undefined,
        put: async (k, v) => void mem.set(k, v),
        deleteAll: async () => mem.clear(),
        setAlarm: async () => {},
        deleteAlarm: async () => {},
      },
    })
  }
  const env: Env = {
    ALLOWED_ORIGINS: origin,
    BOXES: {
      idFromName: name => name,
      get: id => ({
        // the real platform holds new events back while storage is in use (input gates); one at a time is the same here
        fetch: req => {
          const name = id as string
          if (!boxes.has(name)) boxes.set(name, make(name))
          const next = (queue.get(name) ?? Promise.resolve()).then(() => boxes.get(name)!.fetch(req))
          queue.set(name, next.catch(() => {}))
          return next
        },
      }),
    },
  }
  return { env, stores }
}
