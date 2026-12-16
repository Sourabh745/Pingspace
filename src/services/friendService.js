import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { db } from './firebase'

export async function sendFriendRequest(sender, receiver) {
  if (sender.uid === receiver.uid) throw new Error('You cannot add yourself.')
  const outgoingRef = doc(db, 'friendRequests', `${sender.uid}_${receiver.uid}`)
  const incomingRef = doc(db, 'friendRequests', `${receiver.uid}_${sender.uid}`)
  const senderFriendRef = doc(db, 'users', sender.uid, 'friends', receiver.uid)
  const receiverFriendRef = doc(db, 'users', receiver.uid, 'friends', sender.uid)
  await runTransaction(db, async (transaction) => {
    const [outgoing, incoming, senderFriend, receiverFriend] = await Promise.all([
      transaction.get(outgoingRef), transaction.get(incomingRef),
      transaction.get(senderFriendRef), transaction.get(receiverFriendRef),
    ])
    if (senderFriend.exists() || receiverFriend.exists()) throw new Error('You are already connected.')
    if (outgoing.exists() && outgoing.data().status === 'pending') throw new Error('A request is already pending.')
    if (incoming.exists() && incoming.data().status === 'pending') throw new Error('They already sent you a request. Find it in Friend Requests.')
    const requestData = {
      senderId: sender.uid,
      senderName: `${sender.firstName} ${sender.lastName}`,
      senderUsername: sender.username,
      receiverId: receiver.uid,
      receiverName: `${receiver.firstName} ${receiver.lastName}`,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    if (outgoing.exists()) transaction.update(outgoingRef, { status: 'pending', createdAt: requestData.createdAt, updatedAt: requestData.updatedAt })
    else transaction.set(outgoingRef, requestData)
  })
}

export function listenToRequests(uid, callback, onError) {
  const incomingQuery = query(collection(db, 'friendRequests'), where('receiverId', '==', uid), where('status', '==', 'pending'))
  let incoming = []
  let outgoing = []
  const outgoingStatuses = new Map()
  const emit = (accepted = []) => callback({ incoming, outgoing, accepted })
  const stopIncoming = onSnapshot(incomingQuery, (snapshot) => { incoming = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })); emit() }, (error) => onError?.(error, 'incoming'))
  const stopOutgoing = onSnapshot(query(collection(db, 'friendRequests'), where('senderId', '==', uid)), (snapshot) => {
    const allOutgoing = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    const accepted = allOutgoing.filter((request) => request.status === 'accepted' && outgoingStatuses.get(request.id) === 'pending')
    allOutgoing.forEach((request) => outgoingStatuses.set(request.id, request.status))
    outgoing = allOutgoing.filter((request) => request.status === 'pending')
    emit(accepted)
  }, (error) => onError?.(error, 'outgoing'))
  return () => { stopIncoming(); stopOutgoing() }
}

export async function respondToFriendRequest(request, uid, accept) {
  const requestRef = doc(db, 'friendRequests', request.id)
  const senderFriendRef = doc(db, 'users', request.senderId, 'friends', request.receiverId)
  const receiverFriendRef = doc(db, 'users', request.receiverId, 'friends', request.senderId)
  const senderProfileRef = doc(db, 'users', request.senderId)
  const receiverProfileRef = doc(db, 'users', request.receiverId)
  await runTransaction(db, async (transaction) => {
    const [requestDoc, senderProfile, receiverProfile] = await Promise.all([
      transaction.get(requestRef), transaction.get(senderProfileRef), transaction.get(receiverProfileRef),
    ])
    if (!requestDoc.exists() || requestDoc.data().receiverId !== uid || requestDoc.data().status !== 'pending') {
      throw new Error('This request is no longer available.')
    }
    transaction.update(requestRef, { status: accept ? 'accepted' : 'rejected', updatedAt: serverTimestamp() })
    if (accept && senderProfile.exists() && receiverProfile.exists()) {
      const sender = senderProfile.data()
      const receiver = receiverProfile.data()
      transaction.set(senderFriendRef, { uid: receiver.uid, firstName: receiver.firstName, lastName: receiver.lastName, username: receiver.username, photoURL: receiver.photoURL || '', createdAt: serverTimestamp() })
      transaction.set(receiverFriendRef, { uid: sender.uid, firstName: sender.firstName, lastName: sender.lastName, username: sender.username, photoURL: sender.photoURL || '', createdAt: serverTimestamp() })
    }
  })
}

export async function cancelFriendRequest(requestId, uid) {
  const requestRef = doc(db, 'friendRequests', requestId)
  await runTransaction(db, async (transaction) => {
    const requestDoc = await transaction.get(requestRef)
    if (!requestDoc.exists() || requestDoc.data().senderId !== uid || requestDoc.data().status !== 'pending') {
      throw new Error('This request can no longer be cancelled.')
    }
    transaction.update(requestRef, { status: 'cancelled', updatedAt: serverTimestamp() })
  })
}

export function listenToFriends(uid, callback, onError) {
  return onSnapshot(collection(db, 'users', uid, 'friends'), async (snapshot) => {
    const friends = await Promise.all(snapshot.docs.map(async (friend) => {
      const profile = await getDoc(doc(db, 'users', friend.id))
      return profile.exists() ? profile.data() : friend.data()
    }))
    callback(friends)
  }, onError)
}

export async function getFriendState(uid, otherUid) {
  const [friendDoc, request, reverseRequest] = await Promise.all([
    getDoc(doc(db, 'users', uid, 'friends', otherUid)),
    getDoc(doc(db, 'friendRequests', `${uid}_${otherUid}`)),
    getDoc(doc(db, 'friendRequests', `${otherUid}_${uid}`)),
  ])
  if (friendDoc.exists()) return 'friends'
  if (request.exists() && request.data().status === 'pending') return 'outgoing'
  if (reverseRequest.exists() && reverseRequest.data().status === 'pending') return 'incoming'
  return 'none'
}

export async function removeFriend(uid, otherUid) {
  const ownFriendRef = doc(db, 'users', uid, 'friends', otherUid)
  const otherFriendRef = doc(db, 'users', otherUid, 'friends', uid)
  await runTransaction(db, async (transaction) => {
    const [ownFriend, otherFriend] = await Promise.all([
      transaction.get(ownFriendRef),
      transaction.get(otherFriendRef),
    ])
    if (ownFriend.exists()) transaction.delete(ownFriendRef)
    if (otherFriend.exists()) transaction.delete(otherFriendRef)
  })
}