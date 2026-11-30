import { createJSONStorage, type PersistOptions, persist } from 'zustand/middleware'
import type { StoreEnhancer } from '../types'

export const withPersist =
  <T>(options: PersistOptions<T>): StoreEnhancer<T> =>
  (initializer) =>
    persist(initializer, { storage: createJSONStorage<T>(() => localStorage), ...options })

export default withPersist
