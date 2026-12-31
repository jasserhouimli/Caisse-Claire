import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api'
import { clearSession } from '../lib/auth'
import {
  USER_ROLES,
  createUser,
  fetchUsers,
  setUserStatus,
  type CreateUserInput,
  type UserAccount,
  type UserRole,
} from '../lib/users'
import './ComptesPage.css'

interface Feedback {
  tone: 'success' | 'error'
  text: string
}

function describeError(caught: unknown, fallback: string): string {
  return caught instanceof ApiError ? caught.message : fallback
}

export function ComptesPage() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<UserAccount[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    fetchUsers(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setAccounts(data)
          setLoading(false)
        }
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === 'AbortError') {
          return
        }
        if (caught instanceof ApiError && caught.status === 401) {
          clearSession()
          navigate('/login', { replace: true })
          return
        }
        setLoadError(describeError(caught, 'Impossible de charger les comptes.'))
        setLoading(false)
      })

    return () => controller.abort()
  }, [navigate])

  async function retryLoad() {
    setLoading(true)
    setLoadError(null)

    try {
      setAccounts(await fetchUsers())
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      setLoadError(describeError(caught, 'Impossible de charger les comptes.'))
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(input: CreateUserInput) {
    try {
      const created = await createUser(input)
      setAccounts((prev) =>
        [...(prev ?? []), created].sort((a, b) =>
          a.email.localeCompare(b.email),
        ),
      )
      setFeedback({
        tone: 'success',
        text: `Compte créé pour ${created.email}.`,
      })
      setCreateOpen(false)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      throw caught
    }
  }

  async function toggleStatus(account: UserAccount) {
    setUpdatingId(account.id)
    setFeedback(null)

    try {
      const updated = await setUserStatus(account.id, !account.isActive)
      setAccounts(
        (prev) =>
          prev?.map((item) => (item.id === updated.id ? updated : item)) ??
          prev,
      )
      setFeedback({
        tone: 'success',
        text: `Compte ${updated.email} ${updated.isActive ? 'activé' : 'désactivé'}.`,
      })
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      setFeedback({
        tone: 'error',
        text: describeError(caught, 'Impossible de modifier ce compte.'),
      })
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="comptes">
      <header className="comptes__header">
        <div>
          <p className="comptes__eyebrow">Administration</p>
          <h1 className="page__title">Comptes</h1>
          <p className="page__subtitle">
            Gérez les comptes Admin et Caissier. Un compte désactivé ne peut
            plus se connecter.
          </p>
        </div>
        <button
          type="button"
          className="comptes__btn comptes__btn--primary"
          onClick={() => setCreateOpen(true)}
        >
          <span aria-hidden="true">+</span> Nouveau compte
        </button>
      </header>

      {feedback && (
        <div
          className={`comptes__feedback comptes__feedback--${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="comptes__feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Masquer le message"
          >
            ✕
          </button>
        </div>
      )}

      <section className="comptes__panel" aria-label="Liste des comptes">
        {loading && (
          <p className="comptes__state" role="status">
            Chargement des comptes…
          </p>
        )}

        {!loading && loadError && (
          <div className="comptes__state comptes__state--error" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="comptes__btn comptes__btn--ghost comptes__btn--small"
              onClick={retryLoad}
            >
              Réessayer
            </button>
          </div>
        )}

        {!loading && !loadError && accounts && accounts.length === 0 && (
          <p className="comptes__state">Aucun compte pour le moment.</p>
        )}

        {!loading && !loadError && accounts && accounts.length > 0 && (
          <div className="comptes__table-wrap">
            <table className="comptes__table">
              <thead>
                <tr>
                  <th scope="col">Compte</th>
                  <th scope="col">Rôle</th>
                  <th scope="col">Statut</th>
                  <th scope="col">
                    <span className="comptes__sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => {
                  const displayName = account.fullName || account.email
                  const updating = updatingId === account.id

                  return (
                    <tr key={account.id}>
                      <td>
                        <div className="comptes__account">
                          <span className="comptes__avatar" aria-hidden="true">
                            {displayName.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <span className="comptes__name">{displayName}</span>
                            <span className="comptes__email">
                              {account.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="comptes__roles">
                          {account.roles.length > 0 ? (
                            account.roles.map((role) => (
                              <span key={role} className="comptes__role">
                                {role}
                              </span>
                            ))
                          ) : (
                            <span className="comptes__muted">—</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          className={
                            account.isActive
                              ? 'comptes__status comptes__status--active'
                              : 'comptes__status comptes__status--inactive'
                          }
                        >
                          {account.isActive ? 'Actif' : 'Inactif'}
                        </span>
                      </td>
                      <td>
                        <div className="comptes__actions">
                          <button
                            type="button"
                            className={
                              account.isActive
                                ? 'comptes__action comptes__action--danger'
                                : 'comptes__action'
                            }
                            disabled={updating}
                            onClick={() => void toggleStatus(account)}
                          >
                            {updating
                              ? 'Enregistrement…'
                              : account.isActive
                                ? 'Désactiver'
                                : 'Activer'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="comptes__note">
        Les comptes ne sont jamais supprimés : désactivez-les pour empêcher la
        connexion.
      </p>

      {createOpen && (
        <CreateAccountDialog
          onSubmit={handleCreate}
          onClose={() => setCreateOpen(false)}
        />
      )}
    </div>
  )
}

interface CreateAccountDialogProps {
  onSubmit: (input: CreateUserInput) => Promise<void>
  onClose: () => void
}

function CreateAccountDialog({ onSubmit, onClose }: CreateAccountDialogProps) {
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Caissier')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await onSubmit({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        role,
      })
    } catch (caught) {
      setError(describeError(caught, 'Impossible de créer le compte.'))
      setSubmitting(false)
    }
  }

  return (
    <div
      className="comptes-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-account-title"
    >
      <form className="comptes-modal__panel" onSubmit={handleSubmit}>
        <header className="comptes-modal__header">
          <div>
            <h2 id="create-account-title" className="comptes-modal__title">
              Nouveau compte
            </h2>
            <p className="comptes-modal__subtitle">
              Le compte peut se connecter dès sa création.
            </p>
          </div>
          <button
            type="button"
            className="comptes-modal__close"
            onClick={onClose}
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="comptes-modal__fields">
          <label className="comptes__field">
            <span>Email</span>
            <input
              className="comptes__input"
              type="email"
              name="email"
              autoComplete="off"
              required
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="comptes__field">
            <span>Nom complet</span>
            <input
              className="comptes__input"
              type="text"
              name="fullName"
              autoComplete="off"
              required
              maxLength={200}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </label>

          <label className="comptes__field">
            <span>Mot de passe</span>
            <input
              className="comptes__input"
              type="password"
              name="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <label className="comptes__field">
            <span>Rôle</span>
            <select
              className="comptes__input"
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
            >
              {USER_ROLES.map((roleOption) => (
                <option key={roleOption} value={roleOption}>
                  {roleOption}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p className="comptes-modal__error" role="alert">
            {error}
          </p>
        )}

        <footer className="comptes-modal__actions">
          <button
            type="button"
            className="comptes__btn comptes__btn--ghost"
            onClick={onClose}
          >
            Annuler
          </button>
          <button
            type="submit"
            className="comptes__btn comptes__btn--primary"
            disabled={submitting}
          >
            {submitting ? 'Création…' : 'Créer le compte'}
          </button>
        </footer>
      </form>
    </div>
  )
}
