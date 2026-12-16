import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, KeyRound, Mail, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { registerWithEmail } from '../services/authService'
import useAuth from '../context/useAuth'

export default function Signup() {
  const { configured } = useAuth()
  const [fields, setFields] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '' })
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setFields((current) => ({ ...current, [key]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    if (!configured) return toast.error('Add your Firebase settings to .env.local first.')
    if (!fields.firstName.trim() || !fields.lastName.trim()) return toast.error('Enter your first and last name.')
    if (fields.password.length < 8) return toast.error('Use a password with at least 8 characters.')
    if (fields.password !== fields.confirm) return toast.error('Your passwords do not match.')
    setBusy(true)
    try { await registerWithEmail(fields) } catch (error) {
      toast.error(error.code === 'auth/email-already-in-use' ? 'An account already uses that email.' : error.message)
    } finally { setBusy(false) }
  }

  return (
    <main className="auth-page signup-page">
      <section className="auth-showcase">
        <Link className="brand-lockup" to="/login"><span className="brand-mark">p</span><span>ping<span className="brand-light">space</span></span></Link>
        <div className="showcase-copy"><div className="eyebrow"><span className="status-dot" /> YOUR PEOPLE ARE HERE</div><h1>More connection.<br /><em>Less distance.</em></h1><p>Find your people, pick up the little threads, and turn ordinary moments into something shared.</p><div className="quote-plate"><span className="quote-glyph">“</span><div><strong>Somebody's glad you showed up.</strong><span>That's a pretty good place to start.</span></div><div className="quote-spark">✳</div></div></div>
        <div className="showcase-foot">Private by design <span className="foot-separator">/</span> Made for your circle</div>
      </section>
      <section className="auth-form-side"><div className="auth-form-wrap signup-wrap">
        <div className="mobile-brand brand-lockup"><span className="brand-mark">p</span><span>ping<span className="brand-light">space</span></span></div>
        <div className="auth-heading"><span className="form-kicker">YOUR SPACE STARTS HERE</span><h2>Come on in.</h2><p>Create your account. Your people are one hello away.</p></div>
        {!configured && <div className="config-note"><strong>Firebase setup needed</strong><span>Set the Vite Firebase keys in <code>.env.local</code> before creating an account.</span></div>}
        <form className="auth-form" onSubmit={submit}>
          <div className="field-row"><label>First name<span className="input-wrap"><UserRound size={17} /><input autoComplete="given-name" required value={fields.firstName} onChange={update('firstName')} placeholder="Jamie" /></span></label><label>Last name<span className="input-wrap"><input autoComplete="family-name" required value={fields.lastName} onChange={update('lastName')} placeholder="Morgan" /></span></label></div>
          <label>Email address<span className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" required value={fields.email} onChange={update('email')} placeholder="you@example.com" /></span></label>
          <label>Password<span className="input-wrap"><KeyRound size={17} /><input type="password" autoComplete="new-password" minLength={8} required value={fields.password} onChange={update('password')} placeholder="At least 8 characters" /></span></label>
          <label>Confirm password<span className="input-wrap"><Check size={17} /><input type="password" autoComplete="new-password" minLength={8} required value={fields.confirm} onChange={update('confirm')} placeholder="Type it again" /></span></label>
          <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Creating account...' : <>Create account <ArrowRight size={17} /></>}</button>
        </form>
        <p className="auth-switch">Already have a space? <Link to="/login">Sign in</Link></p>
      </div></section>
    </main>
  )
}