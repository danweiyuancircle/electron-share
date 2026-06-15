import axios from 'axios'
import * as window from './window'
import pkg from '../../../../package.json'
import { handleEvent } from './util'

const GITHUB_API =
  'https://api.github.com/repos/danweiyuancircle/adb-plus/releases/latest'
const CHECK_INTERVAL = 24 * 60 * 60 * 1000

interface ReleaseInfo {
  version: string
  body: string
  url: string
}

let latestRelease: ReleaseInfo | null = null

function getDownloadUrl(version: string): string {
  const base = `https://github.com/danweiyuancircle/adb-plus/releases/download/v${version}`
  const name = pkg.productName

  if (process.platform === 'darwin') {
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
    return `${base}/${name}-${version}-mac-${arch}.dmg`
  } else if (process.platform === 'win32') {
    return `${base}/${name}-${version}-win-x64.exe`
  }
  return `${base}/${name}-${version}-linux-x64.AppImage`
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1
    if ((pa[i] || 0) < (pb[i] || 0)) return -1
  }
  return 0
}

export async function checkUpdate(manual = false) {
  try {
    const { data } = await axios.get(GITHUB_API, {
      headers: { Accept: 'application/vnd.github.v3+json' },
      timeout: 15000,
    })

    const remoteVersion = (data.tag_name || '').replace(/^v/, '')
    if (!remoteVersion) return

    if (compareVersions(remoteVersion, pkg.version) > 0) {
      latestRelease = {
        version: remoteVersion,
        body: data.body || '',
        url: getDownloadUrl(remoteVersion),
      }
      window.sendTo('main', 'updateAvailable', {
        currentVersion: pkg.version,
        newVersion: remoteVersion,
        releaseNotes: data.body || '',
        downloadUrl: latestRelease.url,
        manual,
      })
    } else if (manual) {
      window.sendTo('main', 'updateNotAvailable')
    }
  } catch {
    if (manual) {
      window.sendTo('main', 'updateError')
    }
  }
}

export function init() {
  setTimeout(() => checkUpdate(), 5000)
  setInterval(() => checkUpdate(), CHECK_INTERVAL)

  handleEvent('getUpdateInfo', () => {
    if (!latestRelease) return null
    return {
      currentVersion: pkg.version,
      newVersion: latestRelease.version,
      releaseNotes: latestRelease.body,
      downloadUrl: latestRelease.url,
    }
  })
}
