import { readFileSync } from 'fs'
import { release as osRelease } from 'os'
import memoize from 'lodash-es/memoize.js'
import { getFsImplementation } from '../fsOperations.js'
import { logError } from '../log.js'

export type AndroidInfo = {
  isAndroid: boolean
  isTermux: boolean
  androidVersion?: string
  apiLevel?: number
  cpuArchitecture: string
  termuxVersion?: string
  hasProot?: boolean
  hasGit?: boolean
  hasNode?: boolean
  hasBun?: boolean
  hasPython?: boolean
  hasJava?: boolean
  hasGradle?: boolean
  availableTools: string[]
  displaySize?: { width: number; height: number }
  screenDensity?: number
  isEmulator: boolean
  manufacturer?: string
  model?: string
}

function readFileSafe(path: string): string | null {
  try {
    return getFsImplementation().readFileSync(path, { encoding: 'utf8' })
  } catch {
    return null
  }
}

export const getAndroidInfo = memoize((): AndroidInfo => {
  const result: AndroidInfo = {
    isAndroid: false,
    isTermux: false,
    cpuArchitecture: process.arch,
    availableTools: [],
    isEmulator: false,
  }

  try {
    const osReleaseStr = osRelease().toLowerCase()
    if (osReleaseStr.includes('android')) {
      result.isAndroid = true
    }

    const procVersion = readFileSafe('/proc/version')
    if (procVersion?.toLowerCase().includes('android')) {
      result.isAndroid = true
    }

    const buildProp = readFileSafe('/system/build.prop')
    if (buildProp) {
      result.isAndroid = true

      const versionMatch = buildProp.match(/ro\.build\.version\.release=(.+)/)
      if (versionMatch) {
        result.androidVersion = versionMatch[1].trim()
      }

      const apiMatch = buildProp.match(/ro\.build\.version\.sdk=(.+)/)
      if (apiMatch) {
        result.apiLevel = parseInt(apiMatch[1].trim(), 10)
      }

      const manufacturerMatch = buildProp.match(/ro\.product\.manufacturer=(.+)/)
      if (manufacturerMatch) {
        result.manufacturer = manufacturerMatch[1].trim()
      }

      const modelMatch = buildProp.match(/ro\.product\.model=(.+)/)
      if (modelMatch) {
        result.model = modelMatch[1].trim()
      }

      const emulatorMatch = buildProp.match(/ro\.product\.device=(.+)/)
      if (emulatorMatch) {
        const device = emulatorMatch[1].trim().toLowerCase()
        result.isEmulator = device.includes('emulator') || 
                            device.includes('vbox') || 
                            device.includes('qemu') ||
                            device.includes('genymotion')
      }
    }

    const termuxVersion = readFileSafe('/data/data/com.termux/files/usr/bin/termux-version')
    if (termuxVersion) {
      result.isTermux = true
      result.termuxVersion = termuxVersion.trim()
    }

    const termuxProperties = readFileSafe('/data/data/com.termux/files/usr/etc/termux.properties')
    if (termuxProperties) {
      result.isTermux = true
    }

    if (process.env.HOME?.includes('/data/data/com.termux')) {
      result.isTermux = true
    }

    if (process.env.TERMUX_VERSION) {
      result.isTermux = true
      result.termuxVersion = process.env.TERMUX_VERSION
    }

    const displayMetrics = readFileSafe('/system/devices/virtual/graphics/fb0/modes')
    if (displayMetrics) {
      const match = displayMetrics.match(/(\d+)x(\d+)/)
      if (match) {
        result.displaySize = {
          width: parseInt(match[1], 10),
          height: parseInt(match[2], 10),
        }
      }
    }

    const density = readFileSafe('/system/build.prop')?.match(/ro\.sf\.lcd_density=(.+)/)
    if (density) {
      result.screenDensity = parseInt(density[1].trim(), 10)
    }

    const toolsToCheck = [
      { name: 'git', path: '/data/data/com.termux/files/usr/bin/git' },
      { name: 'node', path: '/data/data/com.termux/files/usr/bin/node' },
      { name: 'bun', path: '/data/data/com.termux/files/usr/bin/bun' },
      { name: 'python', path: '/data/data/com.termux/files/usr/bin/python' },
      { name: 'java', path: '/data/data/com.termux/files/usr/bin/java' },
      { name: 'gradle', path: '/data/data/com.termux/files/usr/bin/gradle' },
      { name: 'proot', path: '/data/data/com.termux/files/usr/bin/proot' },
    ]

    for (const tool of toolsToCheck) {
      try {
        getFsImplementation().accessSync(tool.path)
        result.availableTools.push(tool.name)
        switch (tool.name) {
          case 'git': result.hasGit = true; break
          case 'node': result.hasNode = true; break
          case 'bun': result.hasBun = true; break
          case 'python': result.hasPython = true; break
          case 'java': result.hasJava = true; break
          case 'gradle': result.hasGradle = true; break
          case 'proot': result.hasProot = true; break
        }
      } catch {
        try {
          const whichPath = require('child_process').execSync(`which ${tool.name}`, { encoding: 'utf8' }).trim()
          if (whichPath) {
            result.availableTools.push(tool.name)
            switch (tool.name) {
              case 'git': result.hasGit = true; break
              case 'node': result.hasNode = true; break
              case 'bun': result.hasBun = true; break
              case 'python': result.hasPython = true; break
              case 'java': result.hasJava = true; break
              case 'gradle': result.hasGradle = true; break
              case 'proot': result.hasProot = true; break
            }
          }
        } catch {
          continue
        }
      }
    }
  } catch (error) {
    logError(error)
  }

  return result
})

export function isAndroid(): boolean {
  return getAndroidInfo().isAndroid
}

export function isTermux(): boolean {
  return getAndroidInfo().isTermux
}

export function getAndroidVersion(): string | undefined {
  return getAndroidInfo().androidVersion
}

export function getApiLevel(): number | undefined {
  return getAndroidInfo().apiLevel
}

export function getAndroidTools(): string[] {
  return getAndroidInfo().availableTools
}

export function getAndroidDeviceInfo(): {
  manufacturer?: string
  model?: string
  isEmulator: boolean
} {
  const info = getAndroidInfo()
  return {
    manufacturer: info.manufacturer,
    model: info.model,
    isEmulator: info.isEmulator,
  }
}