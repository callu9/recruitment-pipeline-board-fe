// 브라우저가 쉬는 서비스 워커를 멈췄다 다시 띄우면 MSW가 가로챌 클라이언트를 잊어 GET이 404로 나간다.
// 조회에만, 404일 때 한 번 다시 활성화하고 재시도한다. 변경 요청에는 쓰지 않는다(중복 실행 방지).
const REACTIVATE_TIMEOUT_MS = 1000

function reactivateMocking(): Promise<void> {
  const container = navigator.serviceWorker
  const controller = container?.controller
  if (!controller) return Promise.resolve()

  return new Promise((resolve) => {
    const done = () => {
      container.removeEventListener('message', onMessage)
      clearTimeout(timer)
      resolve()
    }
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'MOCKING_ENABLED') done()
    }
    const timer = setTimeout(done, REACTIVATE_TIMEOUT_MS)
    container.addEventListener('message', onMessage)
    controller.postMessage('MOCK_ACTIVATE')
  })
}

export async function fetchQuery(url: string): Promise<Response> {
  const response = await fetch(url)
  if (response.status !== 404) return response

  await reactivateMocking()
  return fetch(url)
}
