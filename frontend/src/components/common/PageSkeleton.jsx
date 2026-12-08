const PageSkeleton = ({ label = 'Memuat data', rows = 3 }) => (
  <output aria-label={label} className="screen-stack skeleton-screen">
    <div className="skeleton-header">
      <span />
      <strong />
    </div>
    {Array.from({ length: rows }, (_, index) => (
      <div className="skeleton-row" data-testid="skeleton-row" key={index}>
        <span />
        <strong />
        <em />
      </div>
    ))}
  </output>
)

export default PageSkeleton
