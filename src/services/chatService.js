import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'

export function getConversationId(firstUid, secondUid) {
  return [firstUid, secondUid].sort().join('__')
}

export function listenToConversations(uid, callback, onError) {
  const conversationsQuery = query(collection(db, 'conversations'), where('participants', 'array-contains', uid))
  return onSnapshot(conversationsQuery, (snapshot) => {
    const conversations = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (b.lastMessageAt?.toMillis?.() || 0) - (a.lastMessageAt?.toMillis?.() || 0))
    callback(conversations)
  }, onError)
}

export async function ensureConversation(uid, peer) {
  const id = getConversationId(uid, peer.uid)
  const conversationRef = doc(db, 'conversations', id)
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(conversationRef)
    if (!current.exists()) transaction.set(conversationRef, {
      participants: [uid, peer.uid].sort(),
      createdAt: serverTimestamp(),
      lastMessageAt: serverTimestamp(),
      lastMessage: null,
      unreadBy: { [uid]: 0, [peer.uid]: 0 },
    })
  })
  return id
}

export function listenToMessages(conversationId, callback, onError) {
  const messagesQuery = query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc'))
  return onSnapshot(messagesQuery, (snapshot) => callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))), onError)
}

export async function sendMessage(conversationId, sender, peer, text) {
  const value = text.trim()
  if (!value) throw new Error('Write a message before sending.')
  const conversationRef = doc(db, 'conversations', conversationId)
  const messageRef = doc(collection(db, 'conversations', conversationId, 'messages'))
  await runTransaction(db, async (transaction) => {
    const conversation = await transaction.get(conversationRef)
    if (!conversation.exists() || !conversation.data().participants.includes(sender.uid)) throw new Error('This conversation is unavailable.')
    const unreadBy = conversation.data().unreadBy || {}
    transaction.set(messageRef, {
      senderId: sender.uid,
      text: value,
      createdAt: serverTimestamp(),
      editedAt: null,
      isEdited: false,
      isDeleted: false,
      readBy: [sender.uid],
    })
    transaction.update(conversationRef, {
      lastMessage: { text: value, senderId: sender.uid, messageId: messageRef.id },
      lastMessageAt: serverTimestamp(),
      [`unreadBy.${peer.uid}`]: (unreadBy[peer.uid] || 0) + 1,
    })
  })
  return messageRef.id
}

export async function markConversationRead(conversationId, uid, peerUid) {
  const messagesRef = collection(db, 'conversations', conversationId, 'messages')
  const snapshot = await getDocs(query(messagesRef, where('senderId', '==', peerUid)))
  const unread = snapshot.docs.filter((item) => !item.data().readBy?.includes(uid))
  for (let offset = 0; offset < unread.length; offset += 450) {
    const batch = writeBatch(db)
    unread.slice(offset, offset + 450).forEach((item) => batch.update(item.ref, { readBy: arrayUnion(uid) }))
    await batch.commit()
  }
  const conversationRef = doc(db, 'conversations', conversationId)
  await runTransaction(db, async (transaction) => {
    const conversation = await transaction.get(conversationRef)
    if (!conversation.exists() || !conversation.data().participants.includes(uid)) throw new Error('This conversation is unavailable.')
    transaction.update(conversationRef, { [`unreadBy.${uid}`]: 0 })
  })
}

export async function editMessage(conversationId, messageId, uid, text) {
  const value = text.trim()
  if (!value) throw new Error('A message cannot be empty.')
  const messageRef = doc(db, 'conversations', conversationId, 'messages', messageId)
  await updateDoc(messageRef, { text: value, isEdited: true, editedAt: serverTimestamp() })
}

export async function deleteMessage(conversationId, messageId) {
  const messageRef = doc(db, 'conversations', conversationId, 'messages', messageId)
  await updateDoc(messageRef, { text: '', isDeleted: true, isEdited: false, editedAt: serverTimestamp() })
}

export async function updateTyping(conversationId, uid, isTyping) {
  await setDoc(doc(db, 'conversations', conversationId, 'typing', uid), { userId: uid, isTyping, updatedAt: serverTimestamp() }, { merge: true })
}

export function listenToTyping(conversationId, uid, callback, onError) {
  const typingQuery = query(collection(db, 'conversations', conversationId, 'typing'), where('isTyping', '==', true))
  return onSnapshot(typingQuery, (snapshot) => callback(snapshot.docs.map((item) => item.id).filter((id) => id !== uid)), onError)
}

export function listenToPresence(uid, callback, onError) {
  return onSnapshot(doc(db, 'users', uid), (snapshot) => callback(snapshot.exists() ? snapshot.data() : null), onError)
}