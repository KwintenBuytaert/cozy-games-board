import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'

/** Returns '' when there is none or it can't be loaded: keep showing the thumbnail then. */
export async function loadFullPicture(kind: 'players' | 'games', id: string): Promise<string> {
  try {
    const snapshot = await getDoc(doc(db, kind, id, 'picture', 'full'))
    return snapshot.data()?.dataUrl ?? ''
  } catch (error) {
    console.error('Could not load the picture', error)
    return ''
  }
}
