export interface Ambience {
  resume: () => Promise<void>
  setOn: (on: boolean) => void
  stop: () => void
}

export function createAmbience(): Ambience {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  const length = context.sampleRate * 3
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let index = 0; index < length; index += 1) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    data[index] = last * 3.4
  }
  const noise = context.createBufferSource()
  noise.buffer = buffer
  noise.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 170
  const noiseGain = context.createGain()
  noiseGain.gain.value = 0.28
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(master)

  const low = context.createOscillator()
  low.type = 'sine'
  low.frequency.value = 55
  const mid = context.createOscillator()
  mid.type = 'sine'
  mid.frequency.value = 82
  const tone = context.createGain()
  tone.gain.value = 0.035
  low.connect(tone)
  mid.connect(tone)
  tone.connect(master)

  const drift = context.createOscillator()
  drift.frequency.value = 0.018
  const driftGain = context.createGain()
  driftGain.gain.value = 70
  drift.connect(driftGain)
  driftGain.connect(filter.frequency)

  noise.start()
  low.start()
  mid.start()
  drift.start()

  return {
    async resume() {
      if (context.state !== 'running') await context.resume()
    },
    setOn(on: boolean) {
      const now = context.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.linearRampToValueAtTime(on ? 0.32 : 0, now + 0.45)
    },
    stop() {
      context.close().catch(() => undefined)
    },
  }
}
