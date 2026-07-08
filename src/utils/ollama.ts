import { execSync, spawn } from 'child_process'
import { join } from 'path'
import { isAndroid, isTermux } from './android/androidDetector.js'
import { getAndroidExecutablePath } from './android/androidUtils.js'
import { logError } from './log.js'
import { logForDebugging } from './debug.js'

export type OllamaStatus = {
  installed: boolean
  running: boolean
  version?: string
  baseUrl: string
  modelCount: number
}

export type OllamaModel = {
  name: string
  modified_at: string
  size: number
  digest: string
  details?: {
    format: string
    family: string
    families: string[]
    parameter_size: string
    quantization_level: string
  }
}

const DEFAULT_OLLAMA_URL = 'http://localhost:11434'

function getOllamaBaseUrl(): string {
  return process.env.OLLAMA_BASE_URL ?? DEFAULT_OLLAMA_URL
}

export function getOllamaPath(): string | null {
  if (isAndroid() && isTermux()) {
    const termuxPath = getAndroidExecutablePath('ollama')
    if (termuxPath) return termuxPath
  }

  try {
    const whichPath = execSync('which ollama', { encoding: 'utf8' }).trim()
    if (whichPath) return whichPath
  } catch {
    // not found
  }

  return null
}

export function isOllamaInstalled(): boolean {
  return getOllamaPath() !== null
}

export async function isOllamaRunning(): Promise<boolean> {
  try {
    const url = `${getOllamaBaseUrl()}/api/tags`
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(2000),
    })
    return response.ok
  } catch {
    return false
  }
}

export async function getOllamaStatus(): Promise<OllamaStatus> {
  const installed = isOllamaInstalled()
  const running = await isOllamaRunning()
  const baseUrl = getOllamaBaseUrl()
  let version: string | undefined
  let modelCount = 0

  if (installed) {
    try {
      const ollamaPath = getOllamaPath()
      if (ollamaPath) {
        version = execSync(`${ollamaPath} --version`, {
          encoding: 'utf8',
          timeout: 3000,
        }).trim()
      }
    } catch {
      // ignore
    }
  }

  if (running) {
    try {
      const models = await listOllamaModels()
      modelCount = models.length
    } catch {
      // ignore
    }
  }

  return {
    installed,
    running,
    version,
    baseUrl,
    modelCount,
  }
}

export async function listOllamaModels(): Promise<OllamaModel[]> {
  try {
    const url = `${getOllamaBaseUrl()}/api/tags`
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) {
      return []
    }
    const data = (await response.json()) as { models: OllamaModel[] }
    return data.models ?? []
  } catch (error) {
    logError(error)
    return []
  }
}

export async function pullOllamaModel(
  modelName: string,
  onProgress?: (progress: {
    status: string
    digest?: string
    total?: number
    completed?: number
    percent?: number
  }) => void,
): Promise<boolean> {
  const ollamaPath = getOllamaPath()
  if (!ollamaPath) {
    return false
  }

  return new Promise(resolve => {
    try {
      const child = spawn(ollamaPath, ['pull', modelName], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })

      let stdout = ''
      let stderr = ''

      child.stdout.on('data', data => {
        const text = data.toString()
        stdout += text
        logForDebugging(`[ollama pull] ${text.trim()}`)

        if (onProgress) {
          try {
            const lines = text.trim().split('\n')
            for (const line of lines) {
              if (line.trim().startsWith('{')) {
                const progress = JSON.parse(line)
                onProgress({
                  status: progress.status || 'pulling',
                  digest: progress.digest,
                  total: progress.total,
                  completed: progress.completed,
                  percent:
                    progress.total && progress.completed
                      ? Math.round((progress.completed / progress.total) * 100)
                      : undefined,
                })
              } else if (line.trim()) {
                onProgress({ status: line.trim() })
              }
            }
          } catch {
            // not JSON, ignore
          }
        }
      })

      child.stderr.on('data', data => {
        stderr += data.toString()
        logError(new Error(`[ollama pull stderr] ${data.toString()}`))
      })

      child.on('close', code => {
        resolve(code === 0)
      })

      child.on('error', error => {
        logError(error)
        resolve(false)
      })
    } catch (error) {
      logError(error)
      resolve(false)
    }
  })
}

export async function removeOllamaModel(modelName: string): Promise<boolean> {
  const ollamaPath = getOllamaPath()
  if (!ollamaPath) {
    return false
  }

  try {
    execSync(`${ollamaPath} rm ${modelName}`, {
      encoding: 'utf8',
      timeout: 10000,
    })
    return true
  } catch (error) {
    logError(error)
    return false
  }
}

export async function startOllamaService(): Promise<boolean> {
  const ollamaPath = getOllamaPath()
  if (!ollamaPath) {
    return false
  }

  if (await isOllamaRunning()) {
    return true
  }

  return new Promise(resolve => {
    try {
      const child = spawn(ollamaPath, ['serve'], {
        stdio: 'ignore',
        detached: true,
        env: {
          ...process.env,
          OLLAMA_HOST: '127.0.0.1:11434',
        },
      })

      child.unref()

      setTimeout(async () => {
        const running = await isOllamaRunning()
        resolve(running)
      }, 2000)
    } catch (error) {
      logError(error)
      resolve(false)
    }
  })
}

export function getOllamaInstallInstructions(): string[] {
  const instructions: string[] = []

  if (isAndroid() && isTermux()) {
    instructions.push(
      'Install Ollama on Termux:',
      '  pkg install golang',
      '  git clone https://github.com/ollama/ollama.git',
      '  cd ollama && go generate ./... && go build .',
      '',
      'Or use the pre-built binary:',
      '  pkg install wget',
      '  wget https://ollama.com/download/ollama-linux-arm64',
      '  chmod +x ollama-linux-arm64',
      '  mv ollama-linux-arm64 /data/data/com.termux/files/usr/bin/ollama',
    )
  } else if (process.platform === 'darwin') {
    instructions.push(
      'Install Ollama on macOS:',
      '  Download from https://ollama.com/download/mac',
      '  Or use Homebrew: brew install ollama',
    )
  } else if (process.platform === 'linux') {
    instructions.push(
      'Install Ollama on Linux:',
      '  curl -fsSL https://ollama.com/install.sh | sh',
    )
  } else if (process.platform === 'win32') {
    instructions.push(
      'Install Ollama on Windows:',
      '  Download from https://ollama.com/download/windows',
    )
  } else {
    instructions.push(
      'Install Ollama:',
      '  Visit https://ollama.com/download for instructions',
    )
  }

  instructions.push(
    '',
    'After installation:',
    '  Start Ollama: ollama serve',
    '  Pull a model: ollama pull llama3.2',
    `  Set provider: /provider ollama`,
  )

  return instructions
}

export function getRecommendedLocalModels(): Array<{
  name: string
  description: string
  size: string
  recommended: boolean
}> {
  return [
    {
      name: 'llama3.2',
      description: 'Meta Llama 3.2 - good balance of speed and quality',
      size: '2.0 GB',
      recommended: true,
    },
    {
      name: 'llama3.2:1b',
      description: 'Small and fast, great for mobile devices',
      size: '1.3 GB',
      recommended: false,
    },
    {
      name: 'phi3',
      description: 'Microsoft Phi-3 - small but capable',
      size: '2.3 GB',
      recommended: false,
    },
    {
      name: 'gemma2',
      description: 'Google Gemma 2 - high quality open model',
      size: '5.4 GB',
      recommended: false,
    },
    {
      name: 'mistral',
      description: 'Mistral 7B - fast and efficient',
      size: '4.1 GB',
      recommended: false,
    },
    {
      name: 'qwen2.5',
      description: 'Qwen 2.5 - strong multilingual support',
      size: '4.7 GB',
      recommended: false,
    },
  ]
}
