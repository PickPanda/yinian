import type { StateCreator, StoreApi, StoreMutatorIdentifier } from 'zustand/vanilla'

export type StoreMutators = [StoreMutatorIdentifier, unknown][]

export type StoreCreator<T> = StateCreator<T, StoreMutators, StoreMutators>

export type StoreEnhancer<T> = (initializer: StoreCreator<T>) => StoreCreator<T>

export interface CreateBaseStoreOptions<T> {
  initializer: StoreCreator<T>
  debugName?: string
  enhancers?: StoreEnhancer<T>[]
}

export type DebuggableStoreApi<T> = StoreApi<T> & {
  debugName: string
}
