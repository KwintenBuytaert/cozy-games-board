import { text } from './text'

/** Two JPEG data URLs, small enough for Firestore. */
export interface Picture {
  thumbnail: string // a square, for lists
  full: string // for a detail page
}

/** The file can't be used. The message is in Dutch and can be shown as it is. */
export class PictureError extends Error {}

type Drawable = ImageBitmap | HTMLImageElement | HTMLCanvasElement
type Area = { x: number; y: number; width: number; height: number }

// In pixels and characters. `firestore.rules` refuses more than 250,000 and 20,000 characters.
const FULL = { size: 1024, length: 200_000 }
const THUMBNAIL = { size: 160, length: 15_000 }
const QUALITIES = [0.8, 0.7, 0.6, 0.5]

export async function preparePicture(file: Blob): Promise<Picture> {
  try {
    const { image, release } = await decode(file)
    try {
      return { thumbnail: makeThumbnail(image), full: compress(image, FULL) }
    } finally {
      release()
    }
  } catch (error) {
    console.error('Could not use the picture', error)
    throw new PictureError(text.picture.unusable)
  }
}

async function decode(file: Blob): Promise<{ image: Drawable; release: () => void }> {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { image, release: () => image.close() }
  } catch {
    // The browser may not know the function or its options, or can only decode this in an <img>.
    const url = URL.createObjectURL(file)
    const release = () => URL.revokeObjectURL(url)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      if (!image.width || !image.height) throw new Error('The picture has no size')
      return { image, release }
    } catch (error) {
      release()
      throw error
    }
  }
}

// In two steps, because not every browser smooths well when a photo shrinks this much at once.
function makeThumbnail(image: Drawable) {
  const side = Math.min(image.width, image.height)
  const centre = { x: (image.width - side) / 2, y: (image.height - side) / 2, width: side, height: side }
  const canvas = draw(image, centre, THUMBNAIL.size * 4)
  try {
    return compress(canvas, THUMBNAIL)
  } finally {
    free(canvas)
  }
}

/** Lowers the quality first, and then the size, until the result is short enough. */
function compress(image: Drawable, max: { size: number; length: number }) {
  const all = { x: 0, y: 0, width: image.width, height: image.height }
  for (let size = max.size; size >= 1; size *= 0.75) {
    const canvas = draw(image, all, size)
    try {
      for (const quality of QUALITIES) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        // A browser that is out of memory returns "data:,".
        if (!dataUrl.startsWith('data:image/jpeg;base64,')) throw new Error('No JPEG was made')
        if (dataUrl.length <= max.length) return dataUrl
      }
    } finally {
      free(canvas)
    }
  }
  throw new Error('The picture stays too large')
}

/** Draws an area on a new canvas, at most `size` wide and high, and never enlarged. */
function draw(image: Drawable, area: Area, size: number) {
  const scale = Math.min(1, size / Math.max(area.width, area.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(area.width * scale))
  canvas.height = Math.max(1, Math.round(area.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No canvas available')
  // JPEG has no transparency: without this, transparent parts become black.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    area.x, area.y, area.width, area.height,
    0, 0, canvas.width, canvas.height,
  )
  return canvas
}

// Safari keeps the memory of a canvas for a while, and has little of it on a phone.
function free(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = 0
}
