import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { api, ApiError, TOKEN_KEY } from '../src/api.js'

const originalFetch = globalThis.fetch
beforeEach(() => {
  const values = new Map()
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
  globalThis.window = new EventTarget()
})
afterEach(() => {
  globalThis.fetch = originalFetch
  delete globalThis.localStorage
  delete globalThis.window
})

test('sends DRF token, JSON body and handles 204 logout', async () => {
  localStorage.setItem(TOKEN_KEY, 'current')
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'http://localhost:8000/api/auth/logout/')
    assert.equal(options.headers.Authorization, 'Token current')
    assert.equal(options.method, 'POST')
    assert.equal(options.headers['Content-Type'], 'application/json')
    assert.equal(options.body, '{}')
    return new Response(null, { status: 204 })
  }
  assert.equal(await api('/auth/logout/', { method: 'POST', body: {} }), null)
})

test('public authentication omits any stored token', async () => {
  localStorage.setItem(TOKEN_KEY, 'stale')
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.Authorization, undefined)
    return Response.json({ token: 'new' })
  }
  assert.deepEqual(await api('/auth/login/', { method: 'POST', publicRequest: true }), { token: 'new' })
})

test('401 clears the active session even when its body is not JSON', async () => {
  localStorage.setItem(TOKEN_KEY, 'invalid')
  let expired = false
  window.addEventListener('shiftmatch:expired', () => { expired = true })
  globalThis.fetch = async () => new Response('Unauthorized', { status: 401 })
  await assert.rejects(api('/auth/me/'), ApiError)
  assert.equal(expired, true)
  assert.equal(localStorage.getItem(TOKEN_KEY), null)
})

test('a late 401 from an old token cannot clear a newer session', async () => {
  localStorage.setItem(TOKEN_KEY, 'old')
  globalThis.fetch = async () => {
    localStorage.setItem(TOKEN_KEY, 'new')
    return Response.json({ detail: 'Invalid token' }, { status: 401 })
  }
  await assert.rejects(api('/empleados/'), ApiError)
  assert.equal(localStorage.getItem(TOKEN_KEY), 'new')
})

test('aborting response body parsing never returns a fake successful result', async () => {
  const aborted = new DOMException('Aborted', 'AbortError')
  globalThis.fetch = async () => ({ status: 200, ok: true, json: async () => { throw aborted } })
  await assert.rejects(api('/reporte/'), error => error === aborted)
})

test('preserves field validation errors and reports connection failures', async () => {
  globalThis.fetch = async () => Response.json({ nombre: ['Ya existe.'] }, { status: 400 })
  await assert.rejects(api('/habilidades/'), error => error.status === 400 && error.fields.nombre[0] === 'Ya existe.')
  globalThis.fetch = async () => { throw new TypeError('offline') }
  await assert.rejects(api('/reporte/'), error => error.status === 0 && error.fields.non_field_errors.length === 1)
})
