import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { DrawingCanvas, type DrawingHandle } from '../components/DrawingCanvas'
import { PageHeader } from '../components/PageHeader'
import { renderFlowerCard } from '../lib/flowerCard'
import { canShareFile, saveImage, sendImage } from '../lib/share'
import type { Flower, Student } from '../lib/types'
import { useSession } from '../state/session'

const NAME_MAX = 40
const MEANING_MAX = 200

export function Plant() {
  const { student, flower, plantFlower } = useSession()
  const drawing = useRef<DrawingHandle>(null)
  const [redraw, setRedraw] = useState(false)
  const [empty, setEmpty] = useState(true)
  const [name, setName] = useState(flower?.flowerName ?? '')
  const [meaning, setMeaning] = useState(flower?.meaning ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [touched, setTouched] = useState(false)
  const onChange = useCallback((e: boolean) => setEmpty(e), [])

  if (!student) return null

  async function plant() {
    setTouched(true)
    if (empty || !name.trim() || !meaning.trim() || busy) return
    setBusy(true)
    setError(false)
    try {
      const image = await drawing.current?.toBlob()
      if (!image) return
      await plantFlower({ image, flowerName: name.trim(), meaning: meaning.trim() })
      setRedraw(false)
      setTouched(false)
      window.scrollTo({ top: 0 })
    } catch (e) {
      console.error(e)
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  if (flower && !redraw) return <MyFlower flower={flower} student={student} onRedraw={() => setRedraw(true)} />

  return (
    <main className="paper min-h-dvh pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHeader title="Plant a flower" />
      <div className="mx-auto max-w-md space-y-5 px-5 pt-5">
        <div>
          <h1 className="font-serif text-3xl leading-tight">Plant a flower</h1>
          <p className="mt-1 text-ink-soft">Draw a flower that represents you, your culture, or your time in Singapore.</p>
        </div>

        <DrawingCanvas ref={drawing} onChange={onChange} />
        {touched && empty && <p className="-mt-2 font-semibold text-accent">Draw your flower first.</p>}

        <div className="space-y-1.5">
          <label htmlFor="fname" className="block font-semibold">
            Name your flower
          </label>
          <input
            id="fname"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
            maxLength={NAME_MAX}
            placeholder="e.g. Saudade bloom"
            className="block min-h-13 w-full rounded-xl border-2 border-rule bg-paper px-4 py-3 text-lg focus:border-cover focus:outline-none dark:focus:border-gold"
          />
          {touched && !name.trim() && <p className="text-sm font-semibold text-accent">Give your flower a name.</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="meaning" className="block font-semibold">
            What does it represent?
          </label>
          <textarea
            id="meaning"
            value={meaning}
            onChange={(e) => setMeaning(e.target.value.slice(0, MEANING_MAX))}
            maxLength={MEANING_MAX}
            rows={3}
            placeholder="Yourself, your culture, or your time in Singapore"
            className="block w-full rounded-xl border-2 border-rule bg-paper px-4 py-3 text-lg focus:border-cover focus:outline-none dark:focus:border-gold"
          />
          <p className="text-right font-mono text-sm text-ink-soft">
            {meaning.length} / {MEANING_MAX}
          </p>
          {touched && !meaning.trim() && <p className="-mt-5 text-sm font-semibold text-accent">Tell us what it represents.</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-xl border-2 border-accent/50 bg-accent/10 p-4 font-medium">
            Your flower couldn't be saved on this phone. Your phone may be low on storage. Free up some space and try again.
          </p>
        )}

        <button
          onClick={() => void plant()}
          disabled={busy}
          className="btn-primary min-h-14 w-full rounded-2xl px-6 text-lg font-semibold shadow-md disabled:opacity-60"
        >
          {busy ? 'Planting…' : error ? 'Try again' : flower ? 'Replant my flower' : 'Plant my flower'}
        </button>
        {flower && (
          <button onClick={() => setRedraw(false)} className="min-h-12 w-full font-semibold underline">
            Keep my current flower
          </button>
        )}
      </div>
    </main>
  )
}

/** The planted flower on its own, as a card the student can send or save. */
function MyFlower({ flower, student, onRedraw }: { flower: Flower; student: Student; onRedraw: () => void }) {
  const [card, setCard] = useState<Blob | null>(null)
  const [cardError, setCardError] = useState(false)
  const [shareNote, setShareNote] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setCard(null)
    setCardError(false)
    renderFlowerCard({ ...flower, firstName: student.firstName, country: student.country })
      .then((b) => live && setCard(b))
      .catch((e) => {
        console.error(e)
        if (live) setCardError(true)
      })
    return () => {
      live = false
    }
  }, [flower, student])

  const cardUrl = useMemo(() => (card ? URL.createObjectURL(card) : null), [card])
  useEffect(() => () => void (cardUrl && URL.revokeObjectURL(cardUrl)), [cardUrl])

  // Made ahead of the tap, so the share sheet opens straight away (iPhone requires that).
  const file = useMemo(() => (card ? new File([card], 'my-flower-from-singapore.png', { type: 'image/png' }) : null), [card])
  const canShare = canShareFile(file)

  async function send() {
    if (!file) return
    const r = await sendImage(file, 'Postcards from Singapore', `${flower.flowerName}: a flower I planted at Gardens by the Bay 🌸`)
    if (r === 'failed') setShareNote('Sharing didn\'t work on this phone. Use "Save image" instead.')
  }

  return (
    <main className="paper min-h-dvh pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHeader title="Your flower" />
      <div className="mx-auto max-w-md space-y-5 px-5 pt-5">
        <h1 className="text-center font-serif text-3xl">Your flower is planted</h1>

        {cardUrl ? (
          <img
            src={cardUrl}
            alt={`${flower.flowerName}: ${flower.meaning}. Planted by ${student.firstName}, from ${student.country}.`}
            className="fade-up mx-auto w-full max-w-sm rounded-lg shadow-[0_14px_40px_-12px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <div className="mx-auto max-w-sm space-y-3 rounded-lg border border-rule bg-paper-2/60 p-6 text-center" aria-busy={!cardError}>
            <img src={flower.imageUrl} alt="" className="mx-auto w-48" />
            <p className="font-serif text-2xl break-words">{flower.flowerName}</p>
            <p className="text-ink-soft">{flower.meaning}</p>
          </div>
        )}

        <div className="grid gap-3">
          {cardError && (
            <p role="alert" className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-center font-medium">
              Couldn't create the flower image. Reload the page to try again.
            </p>
          )}
          {canShare && (
            <button onClick={() => void send()} className="btn-primary min-h-14 rounded-2xl px-6 text-lg font-semibold shadow-md">
              Send flower
            </button>
          )}
          <button
            onClick={() => file && void saveImage(file)}
            disabled={!file}
            className={`flex min-h-14 items-center justify-center rounded-2xl px-6 text-lg font-semibold disabled:opacity-50 ${canShare ? 'border-2 border-cover text-cover dark:border-gold dark:text-gold' : 'btn-primary shadow-md'}`}
          >
            {file || cardError ? 'Save image' : 'Preparing image…'}
          </button>
          {shareNote && <p className="text-center text-sm text-accent">{shareNote}</p>}
          <p className="text-center text-sm text-ink-soft">
            Your flower is saved on this phone only. Save the image to keep it after the event.
          </p>
          <button onClick={onRedraw} className="min-h-12 font-semibold underline">
            Draw a new flower instead
          </button>
          <Link to="/passport" className="flex min-h-12 items-center justify-center text-ink-soft underline">
            Back to my passport
          </Link>
        </div>
      </div>
    </main>
  )
}
