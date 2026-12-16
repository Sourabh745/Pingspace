import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, Check, CheckCheck, ChevronDown, Edit3, LoaderCircle, Paperclip, Send, Trash2, UserRoundX } from 'lucide-react'
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import { toast } from 'sonner'
import Avatar from '../common/Avatar'
import ConfirmDialog from '../ui/ConfirmDialog'
import { deleteMessage, editMessage, listenToMessages, listenToTyping, markConversationRead, sendMessage, updateTyping } from '../../services/chatService'

function dateLabel(value) {
  if (!value) return 'Today'
  const date = value.toDate ? value.toDate() : new Date(value)
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  return format(date, 'MMMM d, yyyy')
}

function timeLabel(value) {
  if (!value) return 'now'
  const date = value.toDate ? value.toDate() : new Date(value)
  return format(date, 'h:mm a')
}

export default function ChatView({ conversationId, user, profile, peer, isFriend, friendshipLoaded, friendshipError, onBack }) {
  const [messages, setMessages] = useState([])
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [error, setError] = useState('')
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const typingTimer = useRef(null)

  useEffect(() => {
    if (!friendshipLoaded || !isFriend || friendshipError) return undefined
    const stopMessages = listenToMessages(conversationId, (nextMessages) => {
      setMessages(nextMessages)
      setError('')
      if (nextMessages.some((message) => message.senderId !== user.uid && !message.readBy?.includes(user.uid))) {
        markConversationRead(conversationId, user.uid, peer.uid).catch((cause) => console.error('Could not mark messages read', cause))
      }
    }, (cause) => { console.error('Message listener failed', cause); setError('Messages could not be loaded. Check your connection and try again.') })
    const stopTyping = listenToTyping(conversationId, user.uid, (typingUsers) => setTyping(typingUsers.includes(peer.uid)), (cause) => console.warn('Typing listener failed', cause))
    return () => {
      stopMessages()
      stopTyping()
      clearTimeout(typingTimer.current)
      updateTyping(conversationId, user.uid, false).catch(() => {})
    }
  }, [conversationId, friendshipError, friendshipLoaded, isFriend, peer.uid, user.uid])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length, typing])

  function noteTyping(value) {
    setText(value)
    updateTyping(conversationId, user.uid, Boolean(value.trim())).catch(() => {})
    clearTimeout(typingTimer.current)
    if (value.trim()) typingTimer.current = setTimeout(() => updateTyping(conversationId, user.uid, false).catch(() => {}), 1800)
  }

  async function submit(event) {
    event.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    try {
      await sendMessage(conversationId, user, peer, text)
      setText('')
      updateTyping(conversationId, user.uid, false).catch(() => {})
      inputRef.current?.focus()
    } catch (cause) { toast.error(cause.message || 'Message could not be sent.') } finally { setBusy(false) }
  }

  async function saveEdit(messageId) {
    try { await editMessage(conversationId, messageId, user.uid, editText); setEditingId(null) } catch (cause) { toast.error(cause.message) }
  }

  async function removeMessage(messageId) {
    try { await deleteMessage(conversationId, messageId) } catch (cause) { toast.error(cause.message || 'Message could not be deleted.') }
  }

  const groups = messages.reduce((result, message) => {
    const label = dateLabel(message.createdAt)
    const last = result[result.length - 1]
    if (!last || last.label !== label) result.push({ label, messages: [message] })
    else last.messages.push(message)
    return result
  }, [])
  const lastSeen = peer.lastSeen?.toDate ? formatDistanceToNow(peer.lastSeen.toDate(), { addSuffix: true }) : 'a while ago'

  return (
    <section className="chat-panel">
      <header className="chat-header">
        <button className="icon-button chat-back" title="Back to conversations" onClick={onBack}><ArrowLeft size={18} /></button>
        <Avatar profile={peer} size="medium" online={peer.isOnline} />
        <div className="chat-peer-copy"><strong>{peer.firstName} {peer.lastName}</strong><span>{peer.isOnline ? <><i className="tiny-online" /> Here now</> : `Last seen ${lastSeen}`}</span></div>
      </header>
      <div className="message-scroll">
        {!friendshipLoaded ? <div className="friendship-ended" role="status"><LoaderCircle size={22} className="loading-icon" /><p>Checking your connection...</p></div> : friendshipError ? <div className="friendship-ended" role="status"><h2>Friendship status unavailable</h2><p>{friendshipError}</p></div> : !isFriend ? <div className="friendship-ended" role="status"><span className="friendship-ended-icon"><UserRoundX size={22} /></span><span className="form-kicker">CONVERSATION PAUSED</span><h2>You’re no longer friends</h2><p>You can chat again if you reconnect as friends.</p></div> : <>
        {error && <div className="inline-error">{error}</div>}
        {messages.length === 0 && !error ? <div className="conversation-empty">
          <div className="empty-avatars"><Avatar profile={profile} size="large" /><span className="empty-link-icon">↗</span><Avatar profile={peer} size="large" /></div>
          <span className="form-kicker">A GOOD PLACE TO BEGIN</span><h2>Say hello to {peer.firstName}.</h2><p>No need for a perfect opener. A small hello is a good start.</p><button className="soft-button" onClick={() => inputRef.current?.focus()}>Write the first message <ArrowDown size={15} /></button>
        </div> : groups.map((group) => <div className="message-group" key={group.label}>
          <div className="date-divider"><span>{group.label}</span></div>
          {group.messages.map((message) => {
            const own = message.senderId === user.uid
            const read = message.readBy?.includes(peer.uid)
            return <article className={`message-row ${own ? 'outgoing' : 'incoming'}`} key={message.id}>
              {!own && <Avatar profile={peer} size="small" />}
              <div className="message-content">
                {editingId === message.id ? <div className="message-edit"><textarea value={editText} onChange={(event) => setEditText(event.target.value)} autoFocus /><div><button className="text-button" onClick={() => setEditingId(null)}>Cancel</button><button className="mini-primary" onClick={() => saveEdit(message.id)}>Save</button></div></div> : <div className={`message-bubble ${own ? 'mine' : 'theirs'} ${message.isDeleted ? 'deleted' : ''}`}>
                  {message.isDeleted ? <span>This message was deleted</span> : <span>{message.text}</span>}
                  {message.isEdited && !message.isDeleted && <small className="edited-label">edited</small>}
                </div>}
                <div className="message-meta"><time>{timeLabel(message.createdAt)}</time>{own && (read ? <CheckCheck size={14} className="read-check" /> : <Check size={14} />)}</div>
              </div>
              {own && !message.isDeleted && editingId !== message.id && <div className="message-tools"><button title="Edit message" onClick={() => { setEditingId(message.id); setEditText(message.text) }}><Edit3 size={14} /></button><ConfirmDialog trigger={<button title="Delete message"><Trash2 size={14} /></button>} title="Delete this message?" description="This removes the message for everyone in this conversation." confirmLabel="Delete message" danger onConfirm={() => removeMessage(message.id)} /></div>}
            </article>
          })}
        </div>)}
        {typing && <div className="typing-line"><Avatar profile={peer} size="small" /><span>{peer.firstName} is typing</span><i className="typing-dots"><b /><b /><b /></i></div>}
        <div ref={endRef} />
        </>}
      </div>
      {friendshipLoaded && !friendshipError && isFriend && <div className="composer-wrap">
        <form className="message-composer" onSubmit={submit}>
          <button type="button" className="icon-button composer-tool" title="Attach file" onClick={() => toast.info('File sharing is not enabled yet.')}><Paperclip size={18} /></button>
          <input ref={inputRef} value={text} onChange={(event) => noteTyping(event.target.value)} placeholder={`Message ${peer.firstName}...`} aria-label="Message" />
          <button className="send-button" disabled={!text.trim() || busy} title="Send message"><Send size={17} /></button>
        </form>
        <div className="composer-hint"><span>Be kind. Be you.</span><span>Enter to send <ChevronDown size={12} /></span></div>
      </div>}
    </section>
  )
}