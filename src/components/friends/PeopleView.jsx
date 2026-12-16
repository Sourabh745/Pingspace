import { useEffect, useState } from 'react'
import { ArrowUpRight, Check, CheckCircle2, Clock3, LoaderCircle, MessageCircle, Search, UserMinus, UserPlus, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import Avatar from '../common/Avatar'
import ConfirmDialog from '../ui/ConfirmDialog'
import { cancelFriendRequest, getFriendState, removeFriend, respondToFriendRequest, sendFriendRequest } from '../../services/friendService'
import { searchUsers } from '../../services/userService'

function PersonCard({ person, children, detail }) {
  return <article className="person-card"><Avatar profile={person} size="large" online={person.isOnline} /><div className="person-card-copy"><strong>{person.firstName} {person.lastName}</strong><span>@{person.username || 'member'}</span>{detail && <small>{detail}</small>}</div><div className="person-card-actions">{children}</div></article>
}

export default function PeopleView({ view, user, profile, friends, requests, requestsError, friendsError, profiles, onOpenChat, onProfileSaved }) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState([])
  const [states, setStates] = useState({})
  const [searching, setSearching] = useState(view === 'discover')
  const [saving, setSaving] = useState(false)
  const [sendingRequestUid, setSendingRequestUid] = useState('')
  const [respondingRequestId, setRespondingRequestId] = useState('')
  const [openingChatUid, setOpeningChatUid] = useState('')
  const [form, setForm] = useState({ firstName: profile?.firstName || '', lastName: profile?.lastName || '', username: profile?.username || '', bio: profile?.bio || '' })

  async function openChat(person) {
    if (openingChatUid) return
    setOpeningChatUid(person.uid)
    try { await onOpenChat(person) } finally { setOpeningChatUid('') }
  }

  useEffect(() => {
    let active = true
    if (view !== 'discover') return undefined
    const timer = setTimeout(async () => {
      try {
        const found = await searchUsers(term, user.uid)
        if (active) {
          setResults(found)
          const entries = await Promise.all(found.map(async (person) => [person.uid, await getFriendState(user.uid, person.uid)]))
          if (active) setStates(Object.fromEntries(entries))
        }
      } catch (error) { if (active) toast.error(error.message || 'People could not be searched.') }
      finally { if (active) setSearching(false) }
    }, 250)
    return () => { active = false; clearTimeout(timer) }
  }, [term, user, view])

  async function addFriend(person) {
    if (sendingRequestUid) return
    setSendingRequestUid(person.uid)
    try { await sendFriendRequest(profile, person); setStates((current) => ({ ...current, [person.uid]: 'outgoing' })); toast.success(`Request sent to ${person.firstName}.`) }
    catch (error) { toast.error(error.message) }
    finally { setSendingRequestUid('') }
  }

  async function respond(request, accept) {
    if (respondingRequestId) return
    setRespondingRequestId(request.id)
    try { await respondToFriendRequest(request, user.uid, accept); toast.success(accept ? 'You are now friends. Start a conversation anytime.' : 'Request declined.') }
    catch (error) { toast.error(error.message) }
    finally { setRespondingRequestId('') }
  }

  async function cancel(request) {
    try { await cancelFriendRequest(request.id, user.uid); toast.success('Request cancelled.') } catch (error) { toast.error(error.message) }
  }

  async function unfriend(person) {
    try { await removeFriend(user.uid, person.uid); toast.success(`${person.firstName} was removed from your friends.`) }
    catch (error) { toast.error(error.message || 'Could not remove friend.') }
  }

  async function saveProfile(event) {
    event.preventDefault()
    if (!form.firstName.trim() || !form.lastName.trim() || !form.username.trim()) return toast.error('Name and username are required.')
    setSaving(true)
    try { await onProfileSaved(form); toast.success('Your profile is up to date.') } catch (error) { toast.error(error.message) } finally { setSaving(false) }
  }

  if (view === 'discover') return <section className="people-view">
    <div className="people-heading"><div><span className="form-kicker">THE WORLD, A LITTLE CLOSER</span><h1>Find your people.</h1><p>Browse recent members or search by name, username, or email.</p></div><div className="heading-art"><Users size={24} /><span>✳</span></div></div>
    <div className="people-search"><Search size={18} /><input value={term} onChange={(event) => { const value = event.target.value; setTerm(value); setSearching(true); if (value.trim().length < 2) setResults([]) }} placeholder="Try a name or @username" aria-label="Search people" />{term && <button className="icon-button" onClick={() => { setTerm(''); setResults([]); setSearching(true) }} title="Clear search"><X size={16} /></button>}<span>PEOPLE</span></div>
    {searching ? <div className="people-results"><div className="skeleton-person" /><div className="skeleton-person" /><div className="skeleton-person" /></div> : results.length ? <div className="people-results">{results.map((person) => { const opening = openingChatUid === person.uid; const sending = sendingRequestUid === person.uid; return <PersonCard key={person.uid} person={person} detail={person.bio}>{states[person.uid] === 'outgoing' ? <button className="soft-button" onClick={() => toast.info('Your request is on its way.')}><Clock3 size={15} /> Sent</button> : states[person.uid] === 'friends' ? <button className="soft-button" onClick={() => openChat(person)} disabled={Boolean(openingChatUid)}>{opening ? <LoaderCircle size={15} className="loading-icon" /> : <MessageCircle size={15} />}{opening ? 'Opening...' : 'Message'}</button> : states[person.uid] === 'incoming' ? <button className="soft-button" onClick={() => toast.info('Open Friend requests to respond.')}><ArrowUpRight size={15} /> Respond</button> : <button className="mini-primary" onClick={() => addFriend(person)} disabled={Boolean(sendingRequestUid)}>{sending ? <LoaderCircle size={15} className="loading-icon" /> : <UserPlus size={15} />}{sending ? 'Sending...' : 'Add friend'}</button>}</PersonCard> })}</div> : <div className="search-no-results"><span>⌕</span><h2>No one by that name yet.</h2><p>{term.trim().length < 2 ? 'There are no other members to show yet.' : 'Try another spelling or search by username.'}</p></div>}
  </section>

  if (view === 'requests') return <section className="people-view">
    <div className="people-heading"><div><span className="form-kicker">YOUR CIRCLE IS GROWING</span><h1>Friend requests.</h1><p>New connections start with one small yes.</p></div><div className="heading-art"><UserPlus size={24} /><span>✳</span></div></div>
    {requestsError && <div className="request-error" role="alert">{requestsError}</div>}
    <div className="section-label">INCOMING <span>{requests.incoming.length}</span></div>
    {requests.incoming.length ? <div className="people-results">{requests.incoming.map((request) => { const person = profiles[request.senderId] || { uid: request.senderId, firstName: request.senderName?.split(' ')[0], lastName: request.senderName?.split(' ').slice(1).join(' '), username: request.senderUsername }; const responding = respondingRequestId === request.id; return <PersonCard key={request.id} person={person} detail="Wants to connect with you"><button className="icon-action danger" title={responding ? 'Responding...' : 'Decline'} onClick={() => respond(request, false)} disabled={Boolean(respondingRequestId)}>{responding ? <LoaderCircle size={15} className="loading-icon" /> : <X size={17} />}</button><button className="mini-primary" onClick={() => respond(request, true)} disabled={Boolean(respondingRequestId)}>{responding ? <LoaderCircle size={15} className="loading-icon" /> : <Check size={15} />}{responding ? 'Accepting...' : 'Accept'}</button></PersonCard> })}</div> : <div className="compact-empty"><div className="empty-icon"><UserPlus size={21} /></div><strong>No requests just yet</strong><span>When someone reaches out, you’ll find them here.</span></div>}
    <div className="section-label outgoing-label">SENT <span>{requests.outgoing.length}</span></div>
    {requests.outgoing.length ? <div className="people-results">{requests.outgoing.map((request) => { const person = profiles[request.receiverId] || { uid: request.receiverId, firstName: request.receiverName?.split(' ')[0], lastName: request.receiverName?.split(' ').slice(1).join(' '), username: '' }; return <PersonCard key={request.id} person={person} detail="Waiting for a reply"><button className="text-button" onClick={() => cancel(request)}>Cancel</button></PersonCard> })}</div> : <div className="sent-hint">No sent requests waiting right now.</div>}
  </section>

  if (view === 'friends') return <section className="people-view">
    <div className="people-heading"><div><span className="form-kicker">YOUR PEOPLE</span><h1>Friends.</h1><p>{friends.length ? `${friends.length} good ${friends.length === 1 ? 'connection' : 'connections'} and counting.` : 'Your circle starts with one hello.'}</p></div><div className="heading-art"><Users size={24} /><span>✳</span></div></div>
    {friendsError && <div className="request-error" role="status">{friendsError}</div>}
    {friends.length ? <div className="people-results">{friends.map((person) => { const opening = openingChatUid === person.uid; return <PersonCard key={person.uid} person={person} detail={person.isOnline ? 'Around now' : `@${person.username}`}><button className="mini-primary" onClick={() => openChat(person)} disabled={Boolean(openingChatUid)}>{opening ? <LoaderCircle size={15} className="loading-icon" /> : <MessageCircle size={15} />}{opening ? 'Opening...' : 'Message'}</button><ConfirmDialog trigger={<button className="icon-action danger" title={`Remove ${person.firstName}`}><UserMinus size={16} /></button>} title={`Remove ${person.firstName} from your friends?`} description="You can send a new friend request later, but this connection will disappear from both friend lists." confirmLabel="Remove friend" danger onConfirm={() => unfriend(person)} /></PersonCard> })}</div> : <div className="people-empty"><div className="empty-icon large"><Users size={25} /></div><h2>Your circle is waiting.</h2><p>Find someone you know and send a friend request. Once they accept, you can chat here.</p><button className="primary-button" onClick={() => window.dispatchEvent(new CustomEvent('pingspace:navigate', { detail: 'discover' }))}><UserPlus size={16} /> Find people <ArrowUpRight size={15} /></button></div>}
  </section>

  return <section className="people-view settings-view">
    <div className="people-heading"><div><span className="form-kicker">MAKE YOURSELF AT HOME</span><h1>Profile & settings.</h1><p>A little about you, for the people who find you.</p></div></div>
    <div className="settings-profile"><Avatar profile={profile} size="xlarge" online={profile?.isOnline} /><div><strong>{profile?.firstName} {profile?.lastName}</strong><span>@{profile?.username}</span><small>Profile photo uploads are not configured. Your initials stay yours for now.</small></div></div>
    <form className="profile-form" onSubmit={saveProfile}>
      <div className="field-row"><label>First name<input value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} required /></label><label>Last name<input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} required /></label></div>
      <label>Username<span className="profile-input-prefix">@<input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value.replace(/^@/, '') })} required minLength={3} /></span></label>
      <label>Bio <span className="optional-label">OPTIONAL</span><textarea rows="3" maxLength={180} placeholder="A little about you..." value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} /></label>
      <div className="bio-counter">{form.bio.length}/180</div>
      <div className="profile-form-bottom"><span><CheckCircle2 size={15} /> Your profile is visible to signed-in members.</span><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button></div>
    </form>
  </section>
}