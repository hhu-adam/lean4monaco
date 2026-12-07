import { Memento } from 'vscode'

/** A VS Code `Memento` backed by `localStorage`, with an in-memory fallback. */
export class LocalStorageMemento implements Memento {
  private readonly fallback = new Map<string, unknown>()
  
  constructor(readonly prefix: string) {}

  keys(): readonly string[] {
    const keys = new Set<string>(this.fallback.keys())
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i)
        if (k !== null && k.startsWith(this.prefix)) {
          keys.add(k.slice(this.prefix.length))
        }
      }
    } catch {
      // Ignore localStorage errors and rely on in-memory fallback.
    }
    return Array.from(keys)
  }

  get<T>(key: string): T | undefined
  get<T>(key: string, defaultValue: T): T
  get<T>(key: string, defaultValue?: T): T | undefined {
    try {
      const raw = window.localStorage.getItem(this.prefix + key)
      if (raw !== null) {
        return JSON.parse(raw) as T
      }
    } catch {
      // Fall back to in-memory storage.
    }
    if (this.fallback.has(key)) {
      return this.fallback.get(key) as T
    }
    return defaultValue
  }

  async update(key: string, value: any): Promise<void> {
    if (value === undefined) {
      this.fallback.delete(key)
      try {
        window.localStorage.removeItem(this.prefix + key)
      } catch {
        // Ignore localStorage errors.
      }
      return
    }
    const serialized = JSON.stringify(value)
    try {
      window.localStorage.setItem(this.prefix + key, serialized)
      this.fallback.delete(key)
    } catch {
      // Fall back to in-memory storage and clear any stale localStorage entry.
      try {
        window.localStorage.removeItem(this.prefix + key)
      } catch {
        // Ignore localStorage errors.
      }
      this.fallback.set(key, JSON.parse(serialized))
    }
  }
}
