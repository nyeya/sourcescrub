// Minimal IndexedDB helper for persisting upload data (files + metadata)
// Stores a single key 'currentUpload' in database 'sourcescrub' / store 'uploads'

export interface PersistedFileEntry {
  name: string
  type: string
  size: number
  webkitRelativePath?: string | null
  blob: Blob
}

export interface PersistedUpload {
  type: string
  displayName: string
  totalSize: number
  files: PersistedFileEntry[]
}

const DB_NAME = "sourcescrub"
const STORE_NAME = "uploads"
const DB_VERSION = 1

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
  })
}

export async function saveUpload(upload: PersistedUpload): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const req = store.put(upload, "currentUpload")
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    // If IndexedDB isn't available, just fail silently
    console.warn("Could not save upload to IndexedDB:", err)
  }
}

export async function loadUpload(): Promise<PersistedUpload | null> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly")
      const store = tx.objectStore(STORE_NAME)
      const req = store.get("currentUpload")
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn("Could not load upload from IndexedDB:", err)
    return null
  }
}

export async function clearUpload(): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const req = store.delete("currentUpload")
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn("Could not clear upload from IndexedDB:", err)
  }
}

// Persist arbitrary JSON-able result (e.g., JobResult) in the same store under key 'lastResult'
export async function saveResult(result: any): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const req = store.put(result, "lastResult")
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn("Could not save result to IndexedDB:", err)
  }
}

export async function loadResult(): Promise<any | null> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly")
      const store = tx.objectStore(STORE_NAME)
      const req = store.get("lastResult")
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn("Could not load result from IndexedDB:", err)
    return null
  }
}

export async function clearResult(): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const req = store.delete("lastResult")
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn("Could not clear result from IndexedDB:", err)
  }
}
