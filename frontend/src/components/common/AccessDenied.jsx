import { Link } from 'react-router-dom'

const AccessDenied = ({ backTo, message = 'Kamu tidak punya akses untuk aksi ini.', title = 'Akses ditolak', backLabel = 'Kembali' }) => (
  <section className="screen-stack">
    <div className="empty-card access-denied-card">
      <strong>{title}</strong>
      <span>{message}</span>
      {backTo && (
        <Link className="button-secondary" to={backTo}>
          {backLabel}
        </Link>
      )}
    </div>
  </section>
)

export default AccessDenied
