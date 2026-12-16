import { collection, doc, endAt, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, startAt } from 'firebase/firestore'
import { db } from './firebase'

function normalize(value = '') {
  return value.trim().toLowerCase()
}

export async function createUserProfile(user, { firstName, lastName }) {
  const base = `${normalize(firstName)}.${normalize(lastName)}`
    .replace(/[^a-z0-9.]/g, '').replace(/\.+/g, '.').replace(/^\.|\.$/g, '') || 'member'
  let profile
  await runTransaction(db, async (transaction) => {
    let username = base
    let suffix = 1
    while ((await transaction.get(doc(db, 'usernames', username))).exists()) username = `${base}${suffix++}`
    profile = {
      uid: user.uid,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      firstNameLower: normalize(firstName),
      lastNameLower: normalize(lastName),
      username,
      usernameLower: username,
      email: user.email || '',
      emailLower: normalize(user.email || ''),
      bio: '',
      photoURL: user.photoURL || '',
      isOnline: true,
      lastSeen: null,
      createdAt: serverTimestamp(),
    }
    transaction.set(doc(db, 'usernames', username), { uid: user.uid, createdAt: serverTimestamp() })
    transaction.set(doc(db, 'users', user.uid), profile)
  })
  return profile
}

export function listenToProfile(uid, callback, onError) {
  return onSnapshot(doc(db, 'users', uid), (snapshot) => callback(snapshot.exists() ? snapshot.data() : null), onError)
}

export async function updateUserProfile(uid, changes) {
  const cleanUsername = changes.username.trim().replace(/^@/, '')
  if (!/^[a-z0-9._]{3,24}$/i.test(cleanUsername)) throw new Error('Use 3–24 letters, numbers, dots, or underscores for your username.')
  const safe = {
    firstName: changes.firstName.trim(),
    lastName: changes.lastName.trim(),
    firstNameLower: normalize(changes.firstName),
    lastNameLower: normalize(changes.lastName),
    username: cleanUsername,
    usernameLower: normalize(cleanUsername),
    bio: changes.bio.trim().slice(0, 180),
  }
  await runTransaction(db, async (transaction) => {
    const userRef = doc(db, 'users', uid)
    const usernameRef = doc(db, 'usernames', safe.usernameLower)
    const [userSnapshot, usernameSnapshot] = await Promise.all([transaction.get(userRef), transaction.get(usernameRef)])
    if (!userSnapshot.exists()) throw new Error('Your profile could not be found.')
    if (usernameSnapshot.exists() && usernameSnapshot.data().uid !== uid) throw new Error('That username is already taken.')
    const previousUsername = userSnapshot.data().usernameLower
    const previousRef = previousUsername && previousUsername !== safe.usernameLower ? doc(db, 'usernames', previousUsername) : null
    const previousSnapshot = previousRef ? await transaction.get(previousRef) : null
    transaction.set(usernameRef, { uid, updatedAt: serverTimestamp() })
    if (previousRef && previousSnapshot?.data()?.uid === uid) transaction.delete(previousRef)
    transaction.update(userRef, safe)
  })
}

export async function searchUsers(term, currentUid) {
  const normalized = normalize(term).replace(/^@/, '')
  if (!normalized) {
    const snapshot = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(10)))
    return snapshot.docs.map((item) => item.data()).filter((user) => user.uid !== currentUid)
  }
  const fields = ['firstNameLower', 'lastNameLower', 'usernameLower', 'emailLower']
  const terms = [normalized]
  const nameParts = normalized.split(/\s+/).filter(Boolean)
  if (nameParts.length > 1) terms.push(nameParts[0], nameParts.slice(1).join(' '))
  const searches = [...new Set(terms)].flatMap((value) => fields.map((field) =>
    getDocs(query(collection(db, 'users'), orderBy(field), startAt(value), endAt(`${value}\uf8ff`), limit(30)))))
  const snapshots = await Promise.all(searches)
  const unique = new Map()
  snapshots.forEach((snapshot) => snapshot.docs.forEach((item) => {
    const user = item.data()
    if (user.uid !== currentUid) unique.set(user.uid, user)
  }))
  return [...unique.values()].slice(0, 30)
}