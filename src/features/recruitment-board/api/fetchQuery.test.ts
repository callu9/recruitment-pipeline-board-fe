import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchQuery } from './fetchQuery'

function stubWorker(onPost: () => void) {
  const listeners = new Set<(event: MessageEvent) => void>()
  const container = {
    controller: {
      postMessage: vi.fn(() => {
        onPost()
        listeners.forEach((listener) => listener({ data: { type: 'MOCKING_ENABLED' } } as MessageEvent))
      }),
    },
    addEventListener: (_: string, listener: (event: MessageEvent) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MessageEvent) => void) => listeners.delete(listener),
  }
  vi.stubGlobal('navigator', { serviceWorker: container })
  return container
}

afterEach(() => vi.unstubAllGlobals())

describe('fetchQuery', () => {
  it('404면 가로채기를 다시 켠 뒤 한 번만 다시 요청한다', async () => {
    let active = false
    const container = stubWorker(() => (active = true))
    const fetchMock = vi.fn(async () => new Response('[]', { status: active ? 200 : 404 }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await fetchQuery('/api/applicants')

    expect(response.status).toBe(200)
    expect(container.controller.postMessage).toHaveBeenCalledWith('MOCK_ACTIVATE')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('404가 아니면 다시 요청하지 않는다', async () => {
    const container = stubWorker(() => {})
    const fetchMock = vi.fn(async () => new Response('', { status: 503 }))
    vi.stubGlobal('fetch', fetchMock)

    expect((await fetchQuery('/api/applicants')).status).toBe(503)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(container.controller.postMessage).not.toHaveBeenCalled()
  })
})
