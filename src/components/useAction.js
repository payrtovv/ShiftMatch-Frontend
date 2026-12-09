import { useState } from 'react'
export default function useAction() {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  async function run(action) {
    setBusy(true); setError(null)
    try { await action() }
    catch (err) { setError(err) }
    finally { setBusy(false) }
  }
  return { error, busy, run }
}
