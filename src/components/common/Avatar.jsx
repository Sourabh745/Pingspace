export default function Avatar({ profile, size = 'medium', online = false, className = '' }) {
  const name = profile?.firstName || profile?.displayName || profile?.username || 'New friend'
  const last = profile?.lastName || ''
  const initials = `${name.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase()
  const seed = profile?.uid || profile?.username || name
  const hue = [...seed].reduce((total, character) => total + character.charCodeAt(0), 0) % 360
  return (
    <span className={`avatar avatar-${size} ${className}`} style={{ '--avatar-hue': hue }}>
      {profile?.photoURL ? <img src={profile.photoURL} alt="" /> : <span>{initials || 'P'}</span>}
      {online && <i className="avatar-presence" aria-label="Online" />}
    </span>
  )
}