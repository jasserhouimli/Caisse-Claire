import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError, getToken } from '../lib/api'
import { getStoredUser, login } from '../lib/auth'
import './LoginPage.css'

export function LoginPage() {
  if (getToken() && getStoredUser()) {
    return <Navigate to="/" replace />
  }

  return <LoginForm />
}

function LoginForm() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await login(email.trim(), password)
      navigate('/', { replace: true })
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Connexion impossible. Réessayez.',
      )
      setSubmitting(false)
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">
          <span className="login__mark" aria-hidden="true">
            CC
          </span>
          <span className="login__brand-name">Caisse Claire</span>
        </div>

        <div className="login__intro">
          <h1 className="login__title">Connexion</h1>
          <p className="login__subtitle">
            Connectez-vous pour accéder à la caisse.
          </p>
        </div>

        <form className="login__form" onSubmit={handleSubmit}>
          <label className="login__field">
            <span>Adresse email</span>
            <input
              className="login__input"
              type="email"
              name="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
              value={email}
              aria-invalid={Boolean(error)}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="login__field">
            <span>Mot de passe</span>
            <input
              className="login__input"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              aria-invalid={Boolean(error)}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          {error && (
            <p className="login__error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login__submit"
            disabled={submitting}
          >
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}
