// Phone-only storage: every passport, stamp photo and flower lives in this browser's IndexedDB.
// IndexedDB stores the photos as real files (Blobs), so a full passport fits easily, unlike localStorage.
import { nameKey } from './validation'
import type { StampKey, Student } from './types'

interface StudentRow extends Student {
  nameKey: string
  createdAt: string
}
export interface SubmissionRow {
  stampKey: StampKey
  photo: Blob
  reflection: string
  createdAt: string
  updatedAt: string
}
export interface FlowerRow {
  image: Blob
  flowerName: string
  meaning: string
  createdAt: string
}

const DB_NAME = 'postcards-from-singapore'
const STORE = 'kv'

const studentKey = (id: string) => `student:${id}`
const subKey = (id: string, stamp: StampKey) => `sub:${id}:${stamp}`
const flowerKey = (id: string) => `flower:${id}`

let dbPromise: Promise<IDBDatabase> | null = null

function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }).catch((e) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  return new Promise<T>((resolve, reject) => {
    const tx = d.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error ?? req.error)
    tx.onabort = () => reject(tx.error ?? new Error('Storage aborted'))
  })
}

const get = <T>(key: string) => run<T | undefined>('readonly', (s) => s.get(key) as IDBRequest<T | undefined>)
const put = (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key))

/** Ask the browser not to clear this site's data when the phone is low on space (Chrome/Android honour this). */
export function requestPersistence() {
  void navigator.storage?.persist?.().catch(() => {})
}

export type FindOrCreate = { ok: true; student: Student; rejoined: boolean } | { ok: false; reason: 'name_mismatch' }

/** Open this student's passport on this phone, creating it the first time. */
export async function findOrCreateStudent(input: Student): Promise<FindOrCreate> {
  const existing = await get<StudentRow>(studentKey(input.studentId))
  if (existing) {
    if (existing.nameKey !== nameKey(input.firstName)) return { ok: false, reason: 'name_mismatch' }
    return { ok: true, student: strip(existing), rejoined: true }
  }
  const row: StudentRow = { ...input, nameKey: nameKey(input.firstName), createdAt: new Date().toISOString() }
  await put(studentKey(input.studentId), row)
  requestPersistence()
  return { ok: true, student: strip(row), rejoined: false }
}

export async function getStudent(studentId: string): Promise<Student | null> {
  const row = await get<StudentRow>(studentKey(studentId))
  return row ? strip(row) : null
}

export async function getSubmissions(studentId: string): Promise<SubmissionRow[]> {
  const prefix = `sub:${studentId}:`
  return run('readonly', (s) => s.getAll(IDBKeyRange.bound(prefix, prefix + '￿')) as IDBRequest<SubmissionRow[]>)
}

/** Save one stamp. `photo` null keeps the photo already saved for it. */
export async function putSubmission(
  studentId: string,
  input: { stampKey: StampKey; photo: Blob | null; reflection: string },
): Promise<SubmissionRow> {
  const key = subKey(studentId, input.stampKey)
  const existing = await get<SubmissionRow>(key)
  const photo = input.photo ?? existing?.photo
  if (!photo) throw new Error('Photo required')
  const now = new Date().toISOString()
  const row: SubmissionRow = {
    stampKey: input.stampKey,
    photo,
    reflection: input.reflection,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  await put(key, row)
  return row
}

export async function getFlower(studentId: string): Promise<FlowerRow | null> {
  return (await get<FlowerRow>(flowerKey(studentId))) ?? null
}

export async function putFlower(studentId: string, input: Omit<FlowerRow, 'createdAt'>): Promise<FlowerRow> {
  const row: FlowerRow = { ...input, createdAt: new Date().toISOString() }
  await put(flowerKey(studentId), row)
  return row
}

function strip(row: StudentRow): Student {
  return { studentId: row.studentId, firstName: row.firstName, country: row.country }
}
