import { RefObject, useEffect } from 'react'
import ResizeSensor from 'licia/ResizeSensor'
import Modal from 'luna-modal'
import { t } from '../../common/i18n'

export function useWindowResize(resizeCallback: () => void) {
  useEffect(() => {
    window.addEventListener('resize', resizeCallback)

    return () => {
      window.removeEventListener('resize', resizeCallback)
    }
  }, [])
}

export function useResizeSensor(
  containerRef: RefObject<HTMLElement | null>,
  resizeCallback: () => void
) {
  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    const resizeSensor = new ResizeSensor(containerRef.current)
    resizeSensor.addListener(resizeCallback)

    return () => {
      resizeSensor.destroy()
    }
  }, [])
}

export interface UpdateInfo {
  currentVersion: string
  newVersion: string
  releaseNotes: string
  downloadUrl: string
  manual?: boolean
}

export function useCheckUpdate(
  onUpdateAvailable: (info: UpdateInfo) => void
) {
  useEffect(() => {
    main.getUpdateInfo().then((info: UpdateInfo | null) => {
      if (info) onUpdateAvailable(info)
    })

    const offUpdateError = main.on('updateError', () => {
      Modal.alert(t('updateErr'))
    })
    const offUpdateNotAvailable = main.on('updateNotAvailable', () => {
      Modal.alert(t('updateNotAvailable'))
    })
    const offUpdateAvailable = main.on(
      'updateAvailable',
      (info: UpdateInfo) => {
        onUpdateAvailable(info)
      }
    )
    return () => {
      offUpdateError()
      offUpdateNotAvailable()
      offUpdateAvailable()
    }
  }, [])
}
