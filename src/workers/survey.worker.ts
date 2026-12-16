interface SurveyRequest {
  id: number
  seed: number
  kind: number
  width: number
  height: number
}

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function noise(x: number, y: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(x0, y0)
  const b = hash(x0 + 1, y0)
  const c = hash(x0, y0 + 1)
  const d = hash(x0 + 1, y0 + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function fbm(x: number, y: number): number {
  let v = 0
  let a = 0.5
  let f = 1
  for (let i = 0; i < 4; i += 1) {
    v += a * noise(x * f, y * f)
    f *= 2
    a *= 0.5
  }
  return v
}

globalThis.onmessage = (event: MessageEvent<SurveyRequest>) => {
  const { id, seed, kind, width, height } = event.data
  const pixels = new Uint8ClampedArray(width * height * 4)
  const shift = (seed % 97) * 0.17
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / width
      const v = y / height
      const lon = u * Math.PI * 2
      const lat = (v - 0.5) * Math.PI
      const px = Math.cos(lat) * Math.cos(lon + shift)
      const py = Math.sin(lat)
      const pz = Math.cos(lat) * Math.sin(lon + shift)
      const n = fbm(px * 2.2 + seed * 0.01, py * 2.2 + pz)
      let r = 90
      let g = 86
      let b = 80
      if (kind === 2 || kind === 3) {
        const band = 0.5 + 0.5 * Math.sin(py * 16 + n * 3)
        r = 150 + band * 80
        g = 110 + band * 40
        b = 70
      } else if (kind === 1 || kind === 6) {
        const sea = n < 0.48
        r = sea ? 24 : 90 + n * 80
        g = sea ? 70 : 100 + n * 40
        b = sea ? 120 : 70
      } else if (kind === 4) {
        r = 170 + n * 40
        g = 190 + n * 30
        b = 200
      } else if (kind === 7) {
        const hot = n > 0.72
        r = hot ? 220 : 50
        g = hot ? 80 : 36
        b = hot ? 40 : 32
      } else if (kind === 5) {
        r = 170 + n * 50
        g = 110 + n * 30
        b = 70
      } else {
        r = 80 + n * 90
        g = 76 + n * 70
        b = 68 + n * 50
      }
      const shade = 0.55 + 0.45 * Math.max(0, px)
      const index = (y * width + x) * 4
      pixels[index] = Math.max(0, Math.min(255, r * shade))
      pixels[index + 1] = Math.max(0, Math.min(255, g * shade))
      pixels[index + 2] = Math.max(0, Math.min(255, b * shade))
      pixels[index + 3] = 255
    }
  }
  globalThis.postMessage({ id, width, height, pixels }, { transfer: [pixels.buffer] })
}
