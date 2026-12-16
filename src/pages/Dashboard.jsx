import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Plus, Search, Sparkles } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import Avatar from '../components/common/Avatar'
import Sidebar from '../components/layout/Sidebar'
import ChatView from '../components/chat/ChatView'
import PeopleView from '../components/friends/PeopleView'
import { listenToConversations, ensureConversation, markConversationRead } from '../services/chatService'
import { listenToFriends, listenToRequests } from '../services/friendService'
import { listenToProfile, updateUserProfile } from '../services/userService'
import useAuth from '../context/useAuth'

function ConversationItem({ conversation, uid, active, person, onClick }) {
  const preview = conversation.lastMessage?.text || 'Start a conversation'
  const unread = conversation.unreadBy?.[uid] || 0
  const sentByMe = conversation.lastMessage?.senderId === uid
  let timestamp = ''
  if (conversation.lastMessageAt?.toDate) timestamp = formatDistanceToNow(conversation.lastMessageAt.toDate(), { addSuffix: false }).replace('about ', '').replace(' minutes', 'm').replace(' minute', 'm').replace(' hours', 'h').replace(' hour', 'h').replace(' days', 'd').replace(' day', 'd').replace(' less than a minute', 'now')
  return <button className={`conversation-item ${active ? 'selected' : ''}`} onClick={onClick}>
    <Avatar profile={person} size="medium" online={person?.isOnline} />
    <span className="conversation-copy"><span className="conversation-title"><strong>{person?.firstName || 'Loading...'} {person?.lastName || ''}</strong><time>{timestamp}</time></span><span className="conversation-preview"><span>{sentByMe && conversation.lastMessage?.text ? 'You: ' : ''}{preview}</span>{unread > 0 && <b className="unread-badge">{unread > 99 ? '99+' : unread}</b>}</span></span>
  </button>
}

export default function Dashboard() {
  const { user, profile, signOutUser } = useAuth()
  const [theme, setTheme] = useState('dark')
  const [view, setView] = useState('chats')
  const [conversations, setConversations] = useState([])
  const [friends, setFriends] = useState([])
  const [friendsLoaded, setFriendsLoaded] = useState(false)
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] })
  const [requestsError, setRequestsError] = useState('')
  const [friendsError, setFriendsError] = useState('')
  const [conversationsError, setConversationsError] = useState('')
  const [profiles, setProfiles] = useState({})
  const [activeId, setActiveId] = useState('')
  const [activePeer, setActivePeer] = useState(null)
  const [search, setSearch] = useState('')
  const [loadingChats, setLoadingChats] = useState(true)
  const previousMessages = useRef(new Map())
  const activeIdRef = useRef('')
  const requestSeeded = useRef(false)
  const previousIncoming = useRef(new Set())
  const profilesRef = useRef(profiles)

  const profileListenerKey = [...new Set([
    ...conversations.flatMap((item) => item.participants.filter((id) => id !== user.uid)),
    ...friends.map((friend) => friend.uid),
    ...requests.incoming.map((request) => request.senderId),
    ...requests.outgoing.map((request) => request.receiverId),
  ])].sort().join(',')

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  useEffect(() => {
    profilesRef.current = profiles
  }, [profiles])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    return () => { delete document.documentElement.dataset.theme }
  }, [theme])

  useEffect(() => {
    const stopConversations = listenToConversations(user.uid, (items) => {
      setConversations(items)
      setLoadingChats(false)
      setConversationsError('')
      items.forEach((item) => {
        const stamp = item.lastMessageAt?.toMillis?.() || 0
        const previous = previousMessages.current.get(item.id)
        const messageId = item.lastMessage?.messageId || `${item.lastMessage?.senderId}:${stamp}`
        if (previous && messageId !== previous.messageId && item.lastMessage?.senderId !== user.uid && activeIdRef.current !== item.id) {
          toast(`New message from ${profilesRef.current[item.participants.find((uid) => uid !== user.uid)]?.firstName || 'a friend'}`, { description: item.lastMessage?.text || 'You have a new message.' })
        }
        previousMessages.current.set(item.id, { messageId, stamp })
      })
    }, (error) => {
      console.error('Conversation listener failed:', error.code, error.message)
      setLoadingChats(false)
      setConversationsError('Conversation access is unavailable. Check that the deployed Firestore rules match this Firebase project.')
    })
    const stopFriends = listenToFriends(user.uid, (items) => {
      setFriends(items)
      setFriendsLoaded(true)
      setFriendsError('')
    }, (error) => {
      console.error('Friends listener failed:', error.code, error.message)
      setFriendsLoaded(true)
      setFriendsError('Friend data is unavailable. Check that the deployed Firestore rules match this Firebase project.')
    })
    const stopRequests = listenToRequests(user.uid, (value) => {
      value.accepted.forEach((request) => toast.success(`${request.receiverName || 'Your friend'} accepted your request.`))
      if (requestSeeded.current) value.incoming
        .filter((request) => !previousIncoming.current.has(request.id))
        .forEach((request) => toast(`Friend request from ${request.senderName || 'someone new'}`, { description: 'Open Friend requests to respond.' }))
      previousIncoming.current = new Set(value.incoming.map((request) => request.id))
      requestSeeded.current = true
      setRequests(value)
    }, (error, direction) => {
      console.error(`Friend request ${direction} listener failed:`, error.code, error.message)
      const message = error.code === 'permission-denied'
        ? 'Firestore denied friend request access. Deploy the latest firestore.rules for this Firebase project.'
        : error.code === 'failed-precondition'
          ? 'Firestore is missing a friend request index. Deploy firestore.indexes.json for this project.'
          : error.code === 'unavailable'
            ? 'Firestore is temporarily unavailable. Check your connection and try again.'
            : `Could not load ${direction} friend requests (${error.code || 'unknown error'}).`
      setRequestsError(message)
    })
    return () => { stopConversations(); stopFriends(); stopRequests() }
  }, [user.uid])

  useEffect(() => {
    const ids = profileListenerKey ? profileListenerKey.split(',') : []
    const stops = ids.map((uid) => listenToProfile(uid, (person) => { if (person) setProfiles((current) => ({ ...current, [uid]: person })) }, () => {}))
    return () => stops.forEach((stop) => stop())
  }, [profileListenerKey])

  useEffect(() => {
    const handleNavigate = (event) => setView(event.detail)
    window.addEventListener('pingspace:navigate', handleNavigate)
    return () => window.removeEventListener('pingspace:navigate', handleNavigate)
  }, [])

  useEffect(() => {
    if (!activeId || !activePeer) return undefined
    return () => markConversationRead(activeId, user.uid, activePeer.uid).catch(() => {})
  }, [activeId, activePeer, user.uid])

  const totalUnread = conversations.reduce((sum, conversation) => sum + (conversation.unreadBy?.[user.uid] || 0), 0)
  const filteredConversations = conversations.filter((conversation) => {
    const peer = profiles[conversation.participants.find((id) => id !== user.uid)]
    const name = `${peer?.firstName || ''} ${peer?.lastName || ''}`.toLowerCase()
    return name.includes(search.trim().toLowerCase())
  })
  const selectedConversation = conversations.find((item) => item.id === activeId)
  const selectedPeerId = selectedConversation?.participants.find((id) => id !== user.uid)
  const peer = (selectedPeerId && profiles[selectedPeerId]) || activePeer

  async function openConversation(person) {
    try {
      const conversationId = await ensureConversation(user.uid, person)
      setActivePeer(person)
      setActiveId(conversationId)
      setView('chats')
      markConversationRead(conversationId, user.uid, person.uid).catch(() => {})
    } catch (error) { toast.error(error.message || 'Could not open this conversation.') }
  }

  async function saveProfile(changes) {
    await updateUserProfile(user.uid, changes)
  }

  return (
    <main className="app-shell">
      <Sidebar profile={profile} view={view} setView={setView} unreadCount={totalUnread} requestCount={requests.incoming.length} onSignOut={signOutUser} theme={theme} onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} />
      {view === 'chats' ? <>
        <aside className={`conversation-sidebar ${activeId ? 'mobile-hidden' : ''}`}>
          <div className="conversation-heading"><div><span className="form-kicker">YOUR INBOX</span><h1>Messages<span className="heading-period">.</span></h1></div><button className="icon-button add-chat-button" title="Start a conversation" onClick={() => setView('discover')}><Plus size={19} /></button></div>
          {conversationsError && <p className="data-error" role="status">{conversationsError}</p>}
          <label className="conversation-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations" /><kbd>⌘ K</kbd></label>
          <div className="conversation-section-heading"><span>RECENT</span><button className="text-button" onClick={() => setView('friends')}>Friends <ArrowUpRight size={13} /></button></div>
          <div className="conversation-list">
            {loadingChats ? <><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /></> : filteredConversations.length ? filteredConversations.map((conversation) => {
              const peerId = conversation.participants.find((id) => id !== user.uid)
              return <ConversationItem key={conversation.id} conversation={conversation} uid={user.uid} person={profiles[peerId]} active={activeId === conversation.id} onClick={() => { setActivePeer(profiles[peerId]); setActiveId(conversation.id); setView('chats'); markConversationRead(conversation.id, user.uid, peerId).catch(() => {}) }} />
            }) : search ? <div className="conversation-empty-mini"><Search size={20} /><span>No conversations found.</span></div> : <div className="conversation-zero"><div className="zero-art"><span className="zero-bubble bubble-one">hey!</span><span className="zero-bubble bubble-two">✳</span><span className="zero-person">☺</span></div><strong>It's quiet in here.</strong><p>That just means your next conversation gets to be the first.</p><button className="mini-primary" onClick={() => setView('discover')}><Plus size={15} /> Find your people</button></div>}
          </div>
          <div className="conversation-footer"><span className="status-dot" /> Your messages stay in sync</div>
        </aside>
        <section className={`main-stage ${activeId ? 'has-chat' : ''}`}>
          {activeId && peer ? <ChatView key={activeId} conversationId={activeId} user={user} profile={profile} peer={peer} isFriend={friends.some((friend) => friend.uid === peer.uid)} friendshipLoaded={friendsLoaded} friendshipError={friendsError} onBack={() => { setActiveId(''); setActivePeer(null) }} /> : <div className="welcome-panel">
            <div className="welcome-topline"><span><span className="status-dot" /> YOUR SPACE IS YOURS</span><span>GOOD TO SEE YOU, {profile?.firstName?.toUpperCase() || 'FRIEND'}</span></div>
            <div className="welcome-content"><div className="welcome-art"><div className="art-sun" /><div className="art-orbit orbit-a" /><div className="art-orbit orbit-b" /><div className="art-chat chat-a"><span /> <span /> <span /></div><div className="art-chat chat-b"><span /><span /></div><div className="art-star star-one">✳</div><div className="art-star star-two">✦</div><div className="art-halo" /></div><span className="form-kicker">A LITTLE ROOM FOR CONNECTION</span><h1>A little space<span className="heading-period">.</span><br /><em>Come as you are.</em></h1><p>Choose a conversation, or find someone you’d like to get to know.</p><div className="welcome-actions"><button className="primary-button" onClick={() => setView('discover')}><Sparkles size={16} /> Discover people <ArrowUpRight size={16} /></button><button className="soft-button" onClick={() => setView('friends')}>See your friends</button></div></div>
            <div className="welcome-bottom"><div><span className="welcome-number">01</span><span>Find a familiar face</span></div><div><span className="welcome-number">02</span><span>Say the thing you've been meaning to</span></div><div><span className="welcome-number">03</span><span>Keep the good going</span></div></div>
          </div>}
        </section>
      </> : <section className="main-stage full-stage"><PeopleView key={profile ? `${profile.uid}-${profile.username}-${profile.firstName}-${profile.lastName}-${profile.bio}` : 'profile-loading'} view={view} user={user} profile={profile} friends={friends} requests={requests} requestsError={requestsError} friendsError={friendsError} profiles={profiles} onOpenChat={openConversation} onProfileSaved={saveProfile} /></section>}
    </main>
  )
}