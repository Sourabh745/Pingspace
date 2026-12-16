import { createUserWithEmailAndPassword, deleteUser, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth'
import { auth } from './firebase'
import { createUserProfile } from './userService'

export function observeAuth(callback) {
  return onAuthStateChanged(auth, callback)
}

export async function registerWithEmail({ firstName, lastName, email, password }) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
  try {
    await updateProfile(credential.user, { displayName: `${firstName.trim()} ${lastName.trim()}` })
    await createUserProfile(credential.user, { firstName, lastName })
    return credential.user
  } catch (error) {
    await deleteUser(credential.user).catch((rollbackError) => console.error('Could not roll back incomplete signup', rollbackError))
    throw error
  }
}

export async function loginWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
  return credential.user
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim())
}

export function logout() {
  return signOut(auth)
}