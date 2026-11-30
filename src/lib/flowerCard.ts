import { HAND, INK, MONO, PAPER, RULE, SERIF, loadFonts, loadPhoto, wrap } from './postcard'

export const FLOWER_CARD_W = 1200
export const FLOWER_CARD_H = 1500

export interface FlowerCardInput {
  /** The transparent PNG drawing. */
  imageUrl: string
  flowerName: string
  meaning: string
  firstName: string
  country: string
}

const MUTED = '#8a8270'
const GREEN = '#1d4a34'

/** Largest font size (stepping down from `max`) at which the text fits in `maxLines` lines. */
function fit(
  ctx: CanvasRenderingContext2D,
  font: (size: number) => string,
  text: string,
  width: number,
  max: number,
  min: number,
  maxLines: number,
) {
  for (let size = max; size >= min; size -= 2) {
    ctx.font = font(size)
    const lines = wrap(ctx, text, width)
    if (lines.length <= maxLines) return { size, lines }
  }
  ctx.font = font(min)
  const lines = wrap(ctx, text, width)
  return {
    size: min,
    lines: lines.length > maxLines ? [...lines.slice(0, maxLines - 1), lines[maxLines - 1].replace(/.{0,2}$/, '…')] : lines,
  }
}

/** A portrait card with the flower on a cream background (never transparent), its name, meaning and who planted it. */
export async function renderFlowerCard(input: FlowerCardInput): Promise<Blob> {
  const [, bloom] = await Promise.all([loadFonts(), loadPhoto(input.imageUrl)])
  const W = FLOWER_CARD_W
  const H = FLOWER_CARD_H
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'

  // Paper, same as the postcard
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = RULE
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, W - 28, H - 28)

  ctx.fillStyle = MUTED
  ctx.font = MONO(22)
  ctx.fillText('POSTCARDS FROM SINGAPORE', W / 2, 100)

  // Soft green disc, like the drawing area, so white petals still show.
  const cx = W / 2
  const cy = 540
  const r = 380
  const g = ctx.createRadialGradient(cx, cy - 60, 40, cx, cy, r)
  g.addColorStop(0, '#e6f2df')
  g.addColorStop(1, '#c9e2bf')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()

  // Stem and leaves, behind the bloom
  ctx.strokeStyle = '#3f7d3a'
  ctx.lineWidth = 14
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx, 560)
  ctx.quadraticCurveTo(cx - 14, 760, cx + 4, 880)
  ctx.stroke()
  ctx.fillStyle = '#5aa04f'
  for (const [lx, ly, rot] of [
    [cx - 56, 780, -0.55],
    [cx + 58, 830, 0.55],
  ]) {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.ellipse(0, 0, 56, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // The bloom, fitted into a square above the stem
  const box = 460
  const scale = Math.min(box / bloom.width, box / bloom.height)
  const bw = bloom.width * scale
  const bh = bloom.height * scale
  ctx.drawImage(bloom, cx - bw / 2, 470 - bh / 2, bw, bh)
  bloom.close()

  const textW = 1020

  // Flower name
  const name = fit(ctx, SERIF, input.flowerName.trim(), textW, 92, 52, 2)
  ctx.fillStyle = INK
  ctx.font = SERIF(name.size)
  let y = 1000
  for (const line of name.lines) {
    y += name.size * 1.08
    ctx.fillText(line, cx, y)
  }

  // Meaning, in handwriting
  const meaningTop = y + 24
  const meaningBottom = 1330
  const maxLines = Math.max(1, Math.floor((meaningBottom - meaningTop) / (36 * 1.2)))
  const meaning = fit(ctx, HAND, input.meaning.trim(), textW, 60, 36, maxLines)
  const lh = meaning.size * 1.2
  const fits = Math.min(meaning.lines.length, Math.floor((meaningBottom - meaningTop) / lh))
  ctx.fillStyle = INK
  ctx.font = HAND(meaning.size)
  meaning.lines.slice(0, fits).forEach((line, i) => ctx.fillText(line, cx, meaningTop + meaning.size + i * lh))

  // Who planted it
  ctx.fillStyle = GREEN
  ctx.font = HAND(54)
  ctx.fillText(`— ${input.firstName}, from ${input.country}`, cx, 1400, textW)

  ctx.fillStyle = MUTED
  ctx.font = MONO(18, false)
  ctx.fillText('Gardens by the Bay · Flower Dome · Christmas Train Show', cx, 1456)

  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'),
  )
}
