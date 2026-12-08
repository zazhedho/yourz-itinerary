import id from '../../i18n/id'

const RetryState = ({ message = id.connectionError, onRetry, title = id.dataNotLoaded, retryLabel = id.tryAgain }) => (
  <div className="retry-state" role="alert">
    <strong>{title}</strong>
    <span>{message}</span>
    {onRetry && (
      <button className="button-secondary" onClick={onRetry} type="button">
        {retryLabel}
      </button>
    )}
  </div>
)

export default RetryState
