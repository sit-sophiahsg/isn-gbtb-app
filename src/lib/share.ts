/** True when this browser can hand an image file to the phone's share sheet. */
export function canShareFile(file: File | null): file is File {
  return !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** "Send": the share sheet with a title and message, for WhatsApp, Instagram, email… */
export async function sendImage(file: File, title: string, text: string): Promise<'sent' | 'cancelled' | 'failed'> {
  try {
    await navigator.share({ files: [file], title, text })
    return 'sent'
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

/**
 * "Save image": on phones, open the share sheet with only the image (no text), so iPhone shows
 * "Save Image" to put it in Photos. Computers, and phones that can't share files, get a normal download.
 */
export async function saveImage(file: File): Promise<void> {
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && canShareFile(file)) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (e) {
      const name = (e as Error).name
      // Closed the sheet, or tapped twice while it was open: nothing to do.
      if (name === 'AbortError' || name === 'InvalidStateError') return
      // Otherwise sharing isn't allowed here: fall through to a download.
    }
  }
  downloadFile(file)
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
