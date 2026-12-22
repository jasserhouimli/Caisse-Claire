import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError, getToken } from '../lib/api'
import { getStoredUser, login } from '../lib/auth'
import { useTheme } from '../hooks/useTheme'
import './LoginPage.css'

export function LoginPage() {
  if (getToken() && getStoredUser()) {
    return <Navigate to="/" replace />
  }

  return <LoginForm />
}

function LoginForm() {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
      <button
        type="button"
        className="login__theme"
        onClick={toggleTheme}
        aria-label={
          theme === 'dark'
            ? 'Activer le mode clair'
            : 'Activer le mode sombre'
        }
        title={
          theme === 'dark'
            ? 'Activer le mode clair'
            : 'Activer le mode sombre'
        }
      >
        {theme === 'dark' ? (
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          </svg>
        )}
      </button>

      <div className="login__shell">
        <aside className="login__aside">
          <div className="login__brand">
            <span className="login__mark" aria-hidden="true">
              CC
            </span>
            <span className="login__brand-name">Caisse Claire</span>
          </div>

          <div className="login__pitch">
            <p className="login__pitch-title">
              Le point de vente,
              <br />
              simplement.
            </p>
            <p className="login__pitch-text">
              Encaissez vos clients, suivez votre catalogue et gardez le stock
              à jour depuis un seul outil.
            </p>
          </div>

          <p className="login__aside-foot">
            Accès réservé à l'équipe du magasin
          </p>
        </aside>

        <div className="login__panel">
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
              <div className="login__password">
                <input
                  className="login__input"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  aria-invalid={Boolean(error)}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="login__password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? 'Masquer le mot de passe'
                      : 'Afficher le mot de passe'
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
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
    </div>
  )
}

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  )
}

function EyeOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.5 7.6A17 17 0 0 0 2 12s3.6 6 10 6c1 0 1.9-.1 2.7-.4" />
      <path d="M9.9 9.9a2.6 2.6 0 0 0 3.7 3.7" />
    </svg>
  )
}
