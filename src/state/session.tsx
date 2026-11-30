import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EVENT } from '../lib/event'
import * as store from '../lib/store'
import type { EventInfo, Flower, JoinResult, StampKey, Student, Submission } from '../lib/types'

export interface SaveInput {
  stampKey: StampKey
  /** A new photo, or null to keep the photo already saved for this stamp. */
  photo: Blob | null
  reflection: string
}

export interface PlantInput {
  /** Transparent PNG of the bloom. */
  image: Blob
  flowerName: string
  meaning: string
}

interface SessionValue {
  loading: boolean
  event: EventInfo | null
  student: Student | null
  submissions: Partial<Record<StampKey, Submission>>
  flower: Flower | null
  /** Set when this phone's saved passport couldn't be read. */
  loadError: boolean
  reload(): Promise<void>
  join(input: Student): Promise<JoinResult>
  saveSubmission(input: SaveInput): Promise<void>
  plantFlower(input: PlantInput): Promise<Flower>
  leave(): Promise<void>
}

const SESSION_KEY = 'postcards:session'

/** Remembers which student is using this browser, so reopening the page goes straight to the passport. */
function readSavedId(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    const id = raw ? (JSON.parse(raw) as { studentId?: unknown }).studentId : null
    return typeof id === 'string' ? id : null
  } catch {
    return null
  }
}

function writeSavedId(studentId: string | null) {
  try {
    if (studentId) localStorage.setItem(SESSION_KEY, JSON.stringify({ studentId }))
    else localStorage.removeItem(SESSION_KEY)
  } catch {
    // Private browsing: they'll just log in again next time.
  }
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [savedId] = useState(readSavedId)
  const [student, setStudent] = useState<Student | null>(null)
  const [subs, setSubs] = useState<Submission[]>([])
  const [flower, setFlower] = useState<Flower | null>(null)
  const [loading, setLoading] = useState(!!savedId)
  const [loadError, setLoadError] = useState(false)

  // Object URLs for the photos and drawing currently shown, released when replaced.
  const urls = useRef(new Map<string, string>())
  const urlFor = useCallback((slot: string, blob: Blob) => {
    const old = urls.current.get(slot)
    if (old) URL.revokeObjectURL(old)
    const url = URL.createObjectURL(blob)
    urls.current.set(slot, url)
    return url
  }, [])
  const releaseAll = useCallback(() => {
    urls.current.forEach((u) => URL.revokeObjectURL(u))
    urls.current.clear()
  }, [])

  const toSubmission = useCallback(
    (r: store.SubmissionRow): Submission => ({
      stampKey: r.stampKey,
      photoUrl: urlFor(`sub:${r.stampKey}`, r.photo),
      reflection: r.reflection,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }),
    [urlFor],
  )
  const toFlower = useCallback(
    (r: store.FlowerRow): Flower => ({
      imageUrl: urlFor('flower', r.image),
      flowerName: r.flowerName,
      meaning: r.meaning,
      createdAt: r.createdAt,
    }),
    [urlFor],
  )

  const clear = useCallback(() => {
    writeSavedId(null)
    setStudent(null)
    setSubs([])
    setFlower(null)
    releaseAll()
  }, [releaseAll])

  const load = useCallback(
    async (studentId: string) => {
      setLoadError(false)
      try {
        const s = await store.getStudent(studentId)
        if (!s) {
          // This phone's data was cleared: back to the login screen.
          clear()
          return
        }
        const [rows, f] = await Promise.all([store.getSubmissions(studentId), store.getFlower(studentId)])
        setStudent(s)
        setSubs(rows.map(toSubmission))
        setFlower(f ? toFlower(f) : null)
        store.requestPersistence()
      } catch (e) {
        console.error(e)
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    },
    [clear, toSubmission, toFlower],
  )

  useEffect(() => {
    if (savedId) void load(savedId)
  }, [savedId, load])

  const reload = useCallback(async () => {
    const id = student?.studentId ?? savedId
    if (id) await load(id)
  }, [student, savedId, load])

  const join = useCallback(
    async (input: Student): Promise<JoinResult> => {
      let result: store.FindOrCreate
      try {
        result = await store.findOrCreateStudent(input)
      } catch (e) {
        console.error(e)
        return { ok: false, reason: 'storage' }
      }
      if (result.ok) {
        releaseAll()
        writeSavedId(result.student.studentId)
        setLoading(true)
        await load(result.student.studentId)
      }
      return result
    },
    [load, releaseAll],
  )

  const saveSubmission = useCallback(
    async (input: SaveInput) => {
      if (!student) throw new Error('Not logged in')
      const row = await store.putSubmission(student.studentId, input)
      const saved = toSubmission(row)
      setSubs((prev) => [...prev.filter((s) => s.stampKey !== saved.stampKey), saved])
    },
    [student, toSubmission],
  )

  const plantFlower = useCallback(
    async (input: PlantInput) => {
      if (!student) throw new Error('Not logged in')
      const f = toFlower(await store.putFlower(student.studentId, input))
      setFlower(f)
      return f
    },
    [student, toFlower],
  )

  const leave = useCallback(async () => clear(), [clear])

  const submissions = useMemo(() => Object.fromEntries(subs.map((s) => [s.stampKey, s])), [subs])
  const event = student ? EVENT : null

  return (
    <SessionContext.Provider
      value={{ loading, event, student, submissions, flower, loadError, reload, join, saveSubmission, plantFlower, leave }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext)
  if (!v) throw new Error('useSession outside SessionProvider')
  return v
}
