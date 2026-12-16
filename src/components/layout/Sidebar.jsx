import { Compass, LogOut, MessageCircle, Moon, Settings2, Sun, Users, UserRoundPlus } from 'lucide-react'
import Avatar from '../common/Avatar'

const navItems = [
  { id: 'chats', label: 'All chats', icon: MessageCircle },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'requests', label: 'Friend requests', icon: UserRoundPlus },
  { id: 'discover', label: 'Discover people', icon: Compass },
]

export default function Sidebar({ profile, view, setView, unreadCount, requestCount, onSignOut, theme, onToggleTheme }) {
  return (
    <aside className="app-sidebar">
      <a className="brand-lockup sidebar-brand" href="/" onClick={(event) => { event.preventDefault(); setView('chats') }}><span className="brand-mark">p</span><span>ping<span className="brand-light">space</span></span></a>
      <button className="sidebar-profile" onClick={() => setView('settings')}>
        <Avatar profile={profile} size="medium" online={profile?.isOnline} />
        <span className="sidebar-profile-text"><strong>{profile?.firstName} {profile?.lastName}</strong><span>@{profile?.username || 'member'}</span></span>
        <span className="profile-menu-dot">•••</span>
      </button>
      <div className="sidebar-rule" />
      <span className="side-label">YOUR SPACE</span>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} title={label} aria-label={label} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => setView(id)}>
            <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            {id === 'chats' && unreadCount > 0 && <span className="nav-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            {id === 'requests' && requestCount > 0 && <span className="nav-count request-count">{requestCount}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip"><span className="tip-spark">✳</span><strong>A note from us</strong><p>Good conversations don't need a reason. Just a hello.</p></div>
        <button title="Profile & settings" aria-label="Profile & settings" className={`nav-item ${view === 'settings' ? 'active' : ''}`} onClick={() => setView('settings')}><Settings2 size={18} strokeWidth={1.8} /><span>Profile & settings</span></button>
        <button className="nav-item theme-item" onClick={onToggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}<span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span></button>
        <button title="Sign out" aria-label="Sign out" className="nav-item logout-item" onClick={onSignOut}><LogOut size={18} strokeWidth={1.8} /><span>Sign out</span></button>
        <div className="sidebar-footer"><span className="status-dot" /> All systems feeling good</div>
      </div>
    </aside>
  )
}