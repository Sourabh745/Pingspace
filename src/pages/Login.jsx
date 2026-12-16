import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, KeyRound, Mail, MessageCircle, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { loginWithEmail, resetPassword } from '../services/authService'
import useAuth from '../context/useAuth'

export default function Login() {
  const { configured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!configured) return toast.error('Add your Firebase settings to .env.local first.')
    setBusy(true)
    try { await loginWithEmail(email, password) } catch (error) {
      toast.error(error.code === 'auth/invalid-credential' ? 'Email or password is incorrect.' : error.message)
    } finally { setBusy(false) }
  }

  async function forgotPassword() {
    if (!email.trim()) return toast.error('Enter your email address first.')
    try { await resetPassword(email); toast.success('Password reset link sent. Check your inbox.') } catch (error) { toast.error(error.message) }
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <Link className="brand-lockup" to="/login"><span className="brand-mark">p</span><span>ping<span className="brand-light">space</span></span></Link>
        <div className="showcase-copy">
          <div className="eyebrow"><Sparkles size={14} /> A little closer, every day</div>
          <h1>Good conversations<br /><em>find their way.</em></h1>
          <p>Make room for the people who make your day better. Your next great conversation starts here.</p>
          <div className="showcase-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-core"><MessageCircle size={34} /></div><span className="orbit-ping ping-one" /><span className="orbit-ping ping-two" /><span className="orbit-ping ping-three" /></div>
        </div>
        <div className="showcase-foot"><span className="status-dot" /> Your people, in one place <span className="foot-separator">/</span> Built for real life</div>
      </section>
      <section className="auth-form-side"><div className="auth-form-wrap">
        <div className="mobile-brand brand-lockup"><span className="brand-mark">p</span><span>ping<span className="brand-light">space</span></span></div>
        <div className="auth-heading"><span className="form-kicker">WELCOME BACK</span><h2>Pick up where<br />you left off.</h2><p>Your conversations are right where you left them.</p></div>
        {!configured && <div className="config-note"><strong>Firebase setup needed</strong><span>Add the values from <code>.env.example</code> to <code>.env.local</code> to connect authentication and chat.</span></div>}
        <form className="auth-form" onSubmit={submit}>
          <label>Email address<span className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></span></label>
          <label>Password<span className="input-wrap"><KeyRound size={17} /><input type="password" autoComplete="current-password" required placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} /></span></label>
          <button type="button" className="text-button forgot-link" onClick={forgotPassword}>Forgot password?</button>
          <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Signing in...' : <>Sign in <ArrowRight size={17} /></>}</button>
        </form>
        <p className="auth-switch">New to PingSpace? <Link to="/signup">Create an account</Link></p>
        <div className="auth-legal">By continuing, you agree to keep your conversations kind and your account secure.</div>
      </div></section>
    </main>
  )
}