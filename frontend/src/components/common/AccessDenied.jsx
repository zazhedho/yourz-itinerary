import { Lock } from 'lucide-react'
import { Link } from 'react-router-dom'

const AccessDenied = ({ backTo, message = 'Kamu tidak punya akses untuk aksi ini.', title = 'Akses ditolak', backLabel = 'Kembali' }) => (
  <section className="screen-stack">
    <div className="empty-card access-denied-card">
      <Lock aria-hidden="true" size={28} />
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
