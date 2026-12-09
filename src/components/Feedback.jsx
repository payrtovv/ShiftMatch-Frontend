export function Errors({ error }) {
  if (!error) return null
  const fields = error.fields ?? { non_field_errors: [error.message || String(error)] }
  return (
    <div className="alert error" role="alert">
      {Object.entries(fields).map(([field, messages]) => (
        <p key={field}>
          {!['detail', 'non_field_errors', '__all__'].includes(field) && (
            <strong>{field}: </strong>
          )}
          {Array.isArray(messages) ? messages.join(' ') : String(messages)}
        </p>
      ))}
    </div>
  )
}

export function Progress({ value, label }) {
  return (
    <div className="progress-group">
      <div className="progress-caption">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <progress max="100" value={Math.min(100, value)} aria-label={label} />
    </div>
  )
}
