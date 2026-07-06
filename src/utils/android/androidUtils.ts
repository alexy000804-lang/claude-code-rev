import { homedir } from 'os'
import { dirname, join, resolve } from 'path'
import { getAndroidInfo, isAndroid, isTermux } from './androidDetector.js'

export function getAndroidHomeDir(): string {
  if (isTermux()) {
    return process.env.HOME || '/data/data/com.termux/files/home'
  }
  return homedir()
}

export function getAndroidCacheDir(): string {
  if (isTermux()) {
    return join(getAndroidHomeDir(), '.cache')
  }
  return join(getAndroidHomeDir(), '.cache')
}

export function getAndroidDataDir(): string {
  if (isTermux()) {
    return join(getAndroidHomeDir(), '.local', 'share')
  }
  return join(getAndroidHomeDir(), '.local', 'share')
}

export function getAndroidConfigDir(): string {
  if (isTermux()) {
    return join(getAndroidHomeDir(), '.config')
  }
  return join(getAndroidHomeDir(), '.config')
}

export function getAndroidClaudeDir(): string {
  return join(getAndroidHomeDir(), '.claude')
}

export function getAndroidProjectsDir(): string {
  return join(getAndroidHomeDir(), 'projects')
}

export function normalizeAndroidPath(path: string): string {
  if (!isAndroid()) {
    return path
  }

  if (path.startsWith('~/')) {
    return path.replace('~/', getAndroidHomeDir() + '/')
  }

  if (!path.startsWith('/')) {
    return resolve(process.cwd(), path)
  }

  return path
}

export function getAndroidTermuxPath(toolName: string): string {
  return `/data/data/com.termux/files/usr/bin/${toolName}`
}

export function getAndroidExecutablePath(toolName: string): string | null {
  const androidPaths = [
    `/data/data/com.termux/files/usr/bin/${toolName}`,
    `/data/data/com.termux/files/usr/local/bin/${toolName}`,
    `/system/bin/${toolName}`,
    `/system/xbin/${toolName}`,
  ]

  for (const path of androidPaths) {
    try {
      require('fs').accessSync(path)
      return path
    } catch {
      continue
    }
  }

  try {
    const whichPath = require('child_process').execSync(`which ${toolName}`, { encoding: 'utf8' }).trim()
    if (whichPath && whichPath !== '') {
      return whichPath
    }
  } catch {
    return null
  }

  return null
}

export function getAndroidTerminalSize(): { columns: number; rows: number } {
  const info = getAndroidInfo()
  
  if (info.displaySize) {
    const charWidth = 8
    const charHeight = 16
    
    const columns = Math.floor(info.displaySize.width / charWidth)
    const rows = Math.floor(info.displaySize.height / charHeight)
    
    return {
      columns: Math.max(80, Math.min(columns, 120)),
      rows: Math.max(24, Math.min(rows, 60)),
    }
  }

  return {
    columns: process.stdout.columns || 80,
    rows: process.stdout.rows || 24,
  }
}

export function formatAndroidPathForDisplay(path: string): string {
  const homeDir = getAndroidHomeDir()
  if (path.startsWith(homeDir)) {
    return path.replace(homeDir, '~')
  }
  return path
}

export function getAndroidStoragePath(): string {
  if (isTermux()) {
    return '/sdcard'
  }
  return '/storage/emulated/0'
}

export function getAndroidExternalStoragePath(): string | null {
  const paths = [
    '/storage/emulated/0',
    '/sdcard',
    '/mnt/sdcard',
    '/storage/sdcard0',
  ]

  for (const path of paths) {
    try {
      require('fs').accessSync(path)
      return path
    } catch {
      continue
    }
  }

  return null
}

export function getAndroidBatteryLevel(): number | null {
  try {
    const batteryPath = '/sys/class/power_supply/battery/capacity'
    const content = require('fs').readFileSync(batteryPath, { encoding: 'utf8' })
    return parseInt(content.trim(), 10)
  } catch {
    try {
      const batteryPaths = [
        '/sys/class/power_supply/battery0/capacity',
        '/sys/class/power_supply/battery1/capacity',
        '/sys/class/power_supply/bat0/capacity',
      ]
      for (const path of batteryPaths) {
        try {
          const content = require('fs').readFileSync(path, { encoding: 'utf8' })
          return parseInt(content.trim(), 10)
        } catch {
          continue
        }
      }
    } catch {
      return null
    }
    return null
  }
}

export function isAndroidCharging(): boolean {
  try {
    const statusPath = '/sys/class/power_supply/battery/status'
    const content = require('fs').readFileSync(statusPath, { encoding: 'utf8' })
    return content.trim().toLowerCase() === 'charging'
  } catch {
    try {
      const statusPaths = [
        '/sys/class/power_supply/battery0/status',
        '/sys/class/power_supply/battery1/status',
        '/sys/class/power_supply/bat0/status',
      ]
      for (const path of statusPaths) {
        try {
          const content = require('fs').readFileSync(path, { encoding: 'utf8' })
          return content.trim().toLowerCase() === 'charging'
        } catch {
          continue
        }
      }
    } catch {
      return false
    }
    return false
  }
}

export function getAndroidMemoryInfo(): {
  totalMB: number
  availableMB: number
  usedPercent: number
} | null {
  try {
    const memInfo = require('fs').readFileSync('/proc/meminfo', { encoding: 'utf8' })
    
    const totalMatch = memInfo.match(/MemTotal:\s+(\d+)/)
    const availableMatch = memInfo.match(/MemAvailable:\s+(\d+)/)
    
    if (totalMatch && availableMatch) {
      const totalKB = parseInt(totalMatch[1], 10)
      const availableKB = parseInt(availableMatch[1], 10)
      
      return {
        totalMB: Math.round(totalKB / 1024),
        availableMB: Math.round(availableKB / 1024),
        usedPercent: Math.round(((totalKB - availableKB) / totalKB) * 100),
      }
    }
  } catch {
    return null
  }
  return null
}

export function getAndroidCpuInfo(): {
  cores: number
  model: string
} | null {
  try {
    const cpuInfo = require('fs').readFileSync('/proc/cpuinfo', { encoding: 'utf8' })
    
    const modelMatch = cpuInfo.match(/model\s+name\s*:\s*(.+)/)
    const coresMatch = cpuInfo.match(/processor\s*:\s*\d+/g)
    
    return {
      cores: coresMatch ? coresMatch.length : 1,
      model: modelMatch ? modelMatch[1].trim() : 'Unknown',
    }
  } catch {
    return null
  }
}

export function getAndroidNetworkInfo(): {
  isConnected: boolean
  ipAddress?: string
  networkType?: string
} {
  try {
    const result = require('child_process').execSync('ip addr show', { encoding: 'utf8' })
    
    const ipMatch = result.match(/inet\s+(\d+\.\d+\.\d+\.\d+)/)
    const networkType = result.includes('wlan') ? 'wifi' : 
                        result.includes('eth') ? 'ethernet' : 
                        result.includes('rmnet') ? 'mobile' : 'unknown'
    
    return {
      isConnected: !!ipMatch && ipMatch[1] !== '127.0.0.1',
      ipAddress: ipMatch ? ipMatch[1] : undefined,
      networkType,
    }
  } catch {
    return {
      isConnected: false,
    }
  }
}

export function optimizeAndroidPerformance(): void {
  if (isAndroid()) {
    process.env.CLAUDE_CODE_SIMPLE = '1'
    process.env.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS = '1'
    process.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1'
  }
}

export function getAndroidEnvironmentSuggestions(): string[] {
  const suggestions: string[] = []
  const info = getAndroidInfo()

  if (!info.hasGit) {
    suggestions.push('Install git with: pkg install git')
  }

  if (!info.hasNode) {
    suggestions.push('Install Node.js with: pkg install nodejs')
  }

  if (!info.hasBun) {
    suggestions.push('Install Bun with: curl -fsSL https://bun.sh/install | bash')
  }

  if (!info.hasPython) {
    suggestions.push('Install Python with: pkg install python')
  }

  if (!info.hasProot) {
    suggestions.push('Install proot with: pkg install proot')
  }

  const memoryInfo = getAndroidMemoryInfo()
  if (memoryInfo && memoryInfo.usedPercent > 80) {
    suggestions.push('High memory usage detected, consider closing other apps')
  }

  const batteryLevel = getAndroidBatteryLevel()
  if (batteryLevel !== null && batteryLevel < 20) {
    suggestions.push('Low battery detected, consider charging your device')
  }

  return suggestions
}