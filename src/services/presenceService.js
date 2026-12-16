import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export async function setPresence(uid, isOnline) {
  await updateDoc(doc(db, 'users', uid), {
    isOnline,
    lastSeen: isOnline ? null : serverTimestamp(),
  })
}

export function startPresence(uid) {
  const update = () => {
    setPresence(uid, document.visibilityState === 'visible').catch((error) => console.warn('Presence update failed', error))
  }
  setPresence(uid, true).catch((error) => console.warn('Presence update failed', error))
  document.addEventListener('visibilitychange', update)
  window.addEventListener('focus', update)
  return () => {
    document.removeEventListener('visibilitychange', update)
    window.removeEventListener('focus', update)
    setPresence(uid, false).catch((error) => console.warn('Presence cleanup failed', error))
  }
}