import { useEffect, useRef, useState } from 'react'
import { Block, Button, Preloader } from 'konsta/react'
import { BrowserMultiFormatReader } from '@zxing/library'

interface BarcodeScannerProps {
  onDetected: (isbn: string) => void
  onClose: () => void
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats: string[] }) => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>
    }
  }
}

export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let stream: MediaStream | null = null
    let raf = 0
    let active = true
    const reader = new BrowserMultiFormatReader()

    const stop = () => {
      cancelAnimationFrame(raf)
      if (stream) {
        stream.getTracks().forEach((t) => t.stop())
      }
      reader.reset()
    }

    const isIsbn = (value: string) => /^\d{10}(\d{3})?$/.test(value.replace(/-/g, ''))

    const normalize = (value: string) => value.replace(/[^\dXx]/g, '')

    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        const video = videoRef.current
        if (!video || !active) return
        video.srcObject = stream
        await video.play()
        setLoading(false)

        if (window.BarcodeDetector) {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8'],
          })
          const tick = async () => {
            if (!active || !video.videoWidth) {
              raf = requestAnimationFrame(tick)
              return
            }
            try {
              const codes = await detector.detect(video)
              for (const c of codes) {
                const raw = normalize(c.rawValue)
                if (isIsbn(raw)) {
                  onDetected(raw)
                  stop()
                  return
                }
              }
            } catch {
              void 0
            }
            raf = requestAnimationFrame(tick)
          }
          raf = requestAnimationFrame(tick)
        } else {
          reader.decodeFromVideoDevice(null, video, (result, err) => {
            if (!active) return
            if (result) {
              const raw = normalize(result.getText())
              if (isIsbn(raw)) {
                onDetected(raw)
                stop()
              }
            }
            if (err && err.name !== 'NotFoundException') {
              setError('Não foi possível ler o código.')
            }
          })
        }
      } catch {
        setError('Permita o acesso à câmera para escanear o ISBN.')
        setLoading(false)
      }
    })()

    return () => {
      active = false
      stop()
    }
  }, [onDetected])

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col safe-pt safe-pb">
      <Block className="flex justify-between items-center text-white px-4">
        <span className="font-semibold">Escanear ISBN</span>
        <Button small rounded clear onClick={onClose}>
          Fechar
        </Button>
      </Block>
      <div className="flex-1 flex items-center justify-center px-4">
        {loading ? <Preloader /> : null}
        <video
          ref={videoRef}
          className="max-h-[70vh] w-full rounded-xl object-cover"
          playsInline
          muted
        />
      </div>
      {error ? (
        <Block className="text-center text-red-300 text-sm px-4 pb-6">{error}</Block>
      ) : (
        <Block className="text-center text-white/70 text-sm px-4 pb-6">
          Aponte para o código de barras do livro
        </Block>
      )}
    </div>
  )
}