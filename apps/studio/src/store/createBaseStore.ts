import { devtools, subscribeWithSelector } from 'zustand/middleware'
import { createStore } from 'zustand/vanilla'
import type {
  CreateBaseStoreOptions,
  DebuggableStoreApi,
  StoreCreator,
  StoreEnhancer,
} from './types'

function applyEnhancers<T>(
  initializer: StoreCreator<T>,
  enhancers: StoreEnhancer<T>[] = [],
): StoreCreator<T> {
  return enhancers.reduce((current, enhancer) => enhancer(current), initializer)
}

export function composeStoreEnhancers<T>(...enhancers: StoreEnhancer<T>[]): StoreEnhancer<T> {
  return (initializer) => applyEnhancers(initializer, enhancers)
}

export function createBaseStore<T>({
  initializer,
  debugName = 'anonymous-store',
  enhancers = [],
}: CreateBaseStoreOptions<T>): DebuggableStoreApi<T> {
  const store = createStore<T>()(
    subscribeWithSelector(devtools(applyEnhancers(initializer, enhancers), { name: debugName })),
  )

  return Object.assign(store, { debugName })
}
