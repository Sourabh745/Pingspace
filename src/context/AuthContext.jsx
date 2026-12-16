import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { logout, observeAuth } from '../services/authService'
import { isFirebaseConfigured } from '../services/firebase'
import { setPresence, startPresence } from '../services/presenceService'
import { listenToProfile } from '../services/userService'
import AuthContext from './auth-context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined
    let stopProfile = () => {}
    let stopPresence = () => {}
    const stopAuth = observeAuth((nextUser) => {
      stopProfile()
      stopPresence()
      setUser(nextUser)
      setProfile(null)
      if (nextUser) {
        stopProfile = listenToProfile(nextUser.uid, setProfile, (error) => {
          console.error('Profile listener failed', error)
          toast.error('Could not load your profile.')
        })
        stopPresence = startPresence(nextUser.uid)
      }
      setLoading(false)
    })
    return () => { stopProfile(); stopPresence(); stopAuth() }
  }, [])

  async function signOutUser() {
    setProfile(null)
    if (user) setPresence(user.uid, false).catch((error) => console.warn('Presence sign-out update failed', error))
    try { await logout() } catch (error) {
      console.error('Sign out failed', error)
      toast.error('Could not sign out. Please try again.')
    }
  }

  return <AuthContext.Provider value={{ user, profile, loading, signOutUser, configured: isFirebaseConfigured }}>{children}</AuthContext.Provider>
}