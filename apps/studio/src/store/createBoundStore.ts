import { shallow } from 'zustand/shallow'
import { useStoreWithEqualityFn } from 'zustand/traditional'
import type { StoreApi } from 'zustand/vanilla'

export type BoundStore<T> = (<U>(
  selector: (state: T) => U,
  equalityFn?: (a: U, b: U) => boolean,
) => U) &
  StoreApi<T>

export function createBoundStore<T>(store: StoreApi<T>): BoundStore<T> {
  const useBoundStore = (<U>(
    selector: (state: T) => U,
    equalityFn: (a: U, b: U) => boolean = shallow,
  ) => useStoreWithEqualityFn(store, selector, equalityFn)) as BoundStore<T>

  return Object.assign(useBoundStore, store)
}
