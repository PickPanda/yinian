import type { StoreEnhancer } from '../types'

function serializeForBroadcast<T extends Record<string, unknown>>(state: T): Partial<T> {
  const result: Partial<T> = {}

  for (const key in state) {
    const typedKey = key as keyof T
    const value = state[typedKey]

    if (typeof value !== 'function') {
      result[typedKey] = value
    }
  }

  return result
}

type SetState<T> = T | Partial<T> | ((state: T) => T | Partial<T>)

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export interface BroadcastOptions {
  channelName?: string
  storageKey?: string
}

export function withBroadcast<T extends Record<string, unknown>>(
  options: BroadcastOptions = {},
): StoreEnhancer<T> {
  return (config) => (set, get, api) => {
    if (typeof window === 'undefined') {
      return config(set, get, api)
    }

    let channel: BroadcastChannel | null = null
    let useLocalStorageFallback = false
    const channelName = options.channelName ?? 'msx-broadcast-global-state-sync'
    const storageKey = options.storageKey ?? '__msx_broadcast_global_state__'

    try {
      channel = new BroadcastChannel(channelName)
    } catch (_e) {
      /** 不支持 BroadcastChannel 的时候 fallback. */
      useLocalStorageFallback = true
    }

    /** 接收其他应用发来的广播信息. */
    if (channel) {
      channel.onmessage = (event) => {
        const partial = event.data

        if (isObject(partial)) {
          set(partial as Partial<T>, false)
        }
      }
    } else {
      window.addEventListener('storage', (e) => {
        if (e.key === storageKey && e.newValue) {
          try {
            const patch = JSON.parse(e.newValue)

            if (isObject(patch)) {
              set(patch as Partial<T>, false)
            }
          } catch {}
        }
      })
    }

    function broadcast(state: T | Partial<T>) {
      const message = serializeForBroadcast(state)
      if (channel) {
        channel.postMessage(message)
      } else if (useLocalStorageFallback) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(message))
        } catch {}
      }
    }

    const wrappedSet = ((partial: SetState<T>, replace?: boolean) => {
      if (typeof partial === 'function') {
        const updater = partial as (state: T) => T | Partial<T>
        const nextState = updater(get())

        if (replace) {
          set(nextState as T, true)
        } else {
          set(nextState, false)
        }

        broadcast(nextState)
        return
      }

      if (replace) {
        set(partial as T, true)
      } else {
        set(partial, false)
      }

      broadcast(partial)
    }) as typeof set

    return config(wrappedSet, get, api)
  }
}

export default withBroadcast
