const Loading = ({ label = 'Memuat data...' }) => (
  <output className="loading-state">
    <span className="loading-dot" />
    <span>{label}</span>
  </output>
)

export default Loading
