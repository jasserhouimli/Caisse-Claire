import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section>
      <h1 className="page__title">Page introuvable</h1>
      <p className="page__subtitle">Cette adresse n'existe pas.</p>
      <p>
        <Link className="page__back" to="/">
          Retour à la caisse
        </Link>
      </p>
    </section>
  )
}
