import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import WaveSurfer from 'wavesurfer.js'
import type { Example } from '@/features/dataset/types'
import { mediaSource } from '@/utils/media-source'

const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

export default function AnnotationAudio({ example }: { example: Example }) {
  const { t } = useTranslation()
  const source = mediaSource(example.filename)
  const audio = useRef<HTMLAudioElement>(null)
  const waveform = useRef<HTMLDivElement>(null)
  const player = useRef<WaveSurfer | null>(null)
  const [audioError, setAudioError] = useState(false)
  const [waveformReady, setWaveformReady] = useState(false)
  const [waveformError, setWaveformError] = useState(false)
  const [zoom, setZoom] = useState(0)
  const [volume, setVolume] = useState(1)
  const [rate, setRate] = useState(1)

  useEffect(() => {
    const container = waveform.current
    const media = audio.current
    if (!container || !media || !source) return
    let active = true
    const wave = WaveSurfer.create({
      container,
      media,
      height: 80,
      dragToSeek: true,
      waveColor: '#64748b',
      progressColor: '#3b82f6',
    })
    player.current = wave
    wave.on('ready', () => {
      if (active) setWaveformReady(true)
    })
    wave.on('error', () => {
      if (active) setWaveformError(true)
    })
    return () => {
      active = false
      player.current = null
      wave.destroy()
    }
  }, [source])

  if (!source || audioError)
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        {t('react.audio-playback-unavailable', 'Audio playback unavailable.')}
      </p>
    )

  return (
    <div className="grid gap-3 bg-muted p-4 sm:p-6">
      <div ref={waveform} className="min-w-0 overflow-hidden rounded-md bg-card" />
      {waveformError && (
        <p role="status" className="text-sm text-muted-foreground">
          {t('react.waveform-unavailable', 'Waveform unavailable.')}
        </p>
      )}
      <audio
        ref={audio}
        src={source}
        preload="metadata"
        controls
        className="w-full"
        aria-label={example.upload_name || t('react.audio-clip', 'Audio clip')}
        onError={() => setAudioError(true)}
        onVolumeChange={(event) =>
          setVolume(event.currentTarget.muted ? 0 : event.currentTarget.volume)
        }
        onRateChange={(event) => setRate(event.currentTarget.playbackRate)}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          {t('react.waveform-zoom', 'Waveform zoom')}
          <input
            type="range"
            min={0}
            max={500}
            step={10}
            value={zoom}
            disabled={!waveformReady || waveformError}
            onChange={(event) => {
              const next = event.target.valueAsNumber
              player.current?.zoom(next)
              setZoom(next)
            }}
          />
        </label>
        <label className="flex items-center gap-2">
          {t('react.audio-volume', 'Volume')}
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={volume}
            onChange={(event) => {
              if (!audio.current) return
              audio.current.muted = false
              audio.current.volume = event.target.valueAsNumber
              setVolume(event.target.valueAsNumber)
            }}
          />
        </label>
        <label className="flex items-center gap-2">
          {t('react.playback-speed', 'Playback speed')}
          <select
            value={rate}
            className="rounded-md border border-input bg-card px-2 py-1"
            onChange={(event) => {
              if (audio.current) audio.current.playbackRate = Number(event.target.value)
            }}
          >
            {playbackRates.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
