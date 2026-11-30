import type { PersistOptions } from 'zustand/middleware'
import { createBaseStore } from './createBaseStore'
import { createBoundStore } from './createBoundStore'
import { withPersist } from './middlewares/persist'
import type { StoreCreator } from './types'

/**
 * Compatibility helper for the common "persisted + bound store" case.
 * Prefer `createBaseStore({ initializer, enhancers, debugName })` for new stores.
 */
export function createPersistedStore<T>(
  initializer: StoreCreator<T>,
  options: PersistOptions<T>,
  debugName?: string,
) {
  return createBoundStore(
    createBaseStore({
      initializer,
      debugName,
      enhancers: [withPersist<T>(options)],
    }),
  )
}
