export interface SurveyImage {
  width: number
  height: number
  pixels: Uint8ClampedArray
}

let worker: Worker | null = null
let nextId = 1

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./survey.worker.ts', import.meta.url), { type: 'module' })
  }
  return worker
}

export function requestSurvey(seed: number, kind: number, width = 192, height = 96): Promise<SurveyImage> {
  const id = nextId
  nextId += 1
  const current = getWorker()
  return new Promise((resolve, reject) => {
    const onMessage = (event: MessageEvent<SurveyImage & { id: number }>) => {
      if (event.data.id !== id) return
      current.removeEventListener('message', onMessage)
      resolve({ width: event.data.width, height: event.data.height, pixels: event.data.pixels })
    }
    current.addEventListener('message', onMessage)
    current.addEventListener(
      'error',
      () => {
        current.removeEventListener('message', onMessage)
        reject(new Error('survey failed'))
      },
      { once: true },
    )
    current.postMessage({ id, seed, kind, width, height })
  })
}
