import { Link } from 'react-router-dom'

export function AccessDeniedPage() {
  return (
    <section>
      <h1 className="page__title">Accès refusé</h1>
      <p className="page__subtitle">
        Cet écran est réservé aux administrateurs.
      </p>
      <p>
        <Link className="page__back" to="/">
          Retour à la caisse
        </Link>
      </p>
    </section>
  )
}
