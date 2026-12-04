import { useState } from 'react'
import { postAccountAction } from './accountApi'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-950 focus:border-blue-600 focus:outline-2 focus:outline-blue-600'

export default function AccountForm({ onSignIn, notice }) {
  const [registering, setRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState([])
  const [registered, setRegistered] = useState(false)
  const action = registering ? 'Create an account' : 'Sign in'

  async function submit(event) {
    event.preventDefault()
    setPending(true)
    setErrors([])

    try {
      const response = await postAccountAction(registering ? 'register' : 'sign-in', { email, password })
      if (!response.ok) {
        if (response.status === 400 || response.status === 401) {
          const problem = await response.json().catch(() => ({}))
          const messages = Object.values(problem.errors ?? {}).flat()
          setErrors(messages.length ? messages : [problem.detail ?? 'Check your details and submit the form again.'])
          return
        }
        throw new Error('Account request failed.')
      }

      if (registering) {
        setPassword('')
        setRegistering(false)
        setRegistered(true)
      } else {
        onSignIn(await response.json())
      }
    } catch {
      setErrors(['The account service is unavailable. Please try again shortly.'])
    } finally {
      setPending(false)
    }
  }

  function toggleForm() {
    setRegistering(!registering)
    setPassword('')
    setErrors([])
    setRegistered(false)
  }

  return (
    <section aria-labelledby="account-heading" className="max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <h1 id="account-heading" className="text-xl font-semibold text-slate-950">{action}</h1>
      {registered ? (
        <p role="status" className="mt-2 text-sm text-emerald-800">Account created. Sign in with your new password.</p>
      ) : (
        <p className="mt-2 text-sm text-slate-600">{notice || 'Sign in to view the five-day forecast.'}</p>
      )}

      <form className="mt-6" onSubmit={submit}>
        <fieldset disabled={pending} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-800">
            Email address
            <input className={inputClass} name="email" type="email" autoComplete="username" required
              maxLength={256} value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <div>
            <label htmlFor="account-password" className="block text-sm font-semibold text-slate-800">Password</label>
            <input className={inputClass} id="account-password" name="password" type="password" required
              autoComplete={registering ? 'new-password' : 'current-password'} maxLength={1024}
              aria-describedby={registering ? 'password-requirements' : undefined}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            {registering && (
              <p id="password-requirements" className="mt-2 text-sm leading-5 text-slate-600">
                Use at least 6 characters, with an uppercase letter, a lowercase letter, a number, and a symbol.
              </p>
            )}
          </div>
          {errors.length > 0 && (
            <ul role="alert" className="list-inside list-disc rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {errors.map((error) => <li key={error}>{error}</li>)}
            </ul>
          )}
          <button type="submit" className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
            {pending ? 'Submitting…' : action}
          </button>
        </fieldset>
      </form>

      <button type="button" disabled={pending} onClick={toggleForm} className="mt-5 text-sm font-semibold text-blue-700 underline-offset-4 hover:underline disabled:opacity-60">
        {registering ? 'Back to sign in' : 'Create an account'}
      </button>
    </section>
  )
}
