export type StampKey = 'flower_home' | 'this_is_sg' | 'swap_story' | 'bridge' | 'seasonal'

export interface EventInfo {
  name: string
  /** ISO date (YYYY-MM-DD); used on the passport and the postcard postmark. */
  eventDate: string
  seasonalTitle: string
  /** Stamp centre text, one line per row (1–3 lines). */
  seasonalStampText: string
  seasonalPrompt: string
}

export interface Student {
  studentId: string
  firstName: string
  country: string
}

export interface Submission {
  stampKey: StampKey
  /** Object URL for the photo saved on this phone. */
  photoUrl: string
  reflection: string
  createdAt: string
  updatedAt: string
}

export interface Flower {
  /** Object URL for the transparent PNG drawing saved on this phone. */
  imageUrl: string
  flowerName: string
  meaning: string
  createdAt: string
}

export type JoinResult =
  | { ok: true; student: Student; rejoined: boolean }
  | { ok: false; reason: 'name_mismatch' | 'storage' }
