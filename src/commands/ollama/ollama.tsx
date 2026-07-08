import chalk from 'chalk'
import * as React from 'react'
import { Text, Box, useInput, Newline } from 'ink'
import type { CommandResultDisplay } from '../../commands.js'
import type { LocalJSXCommandCall } from '../../types/command.js'
import {
  getOllamaStatus,
  listOllamaModels,
  pullOllamaModel,
  removeOllamaModel,
  startOllamaService,
  getOllamaInstallInstructions,
  getRecommendedLocalModels,
  type OllamaStatus,
  type OllamaModel,
} from '../../utils/ollama.js'
import {
  getActiveProviderConfig,
  getAllProviderConfigs,
  normalizeProviderSettingValue,
  getSuggestedModelForProvider,
  getProviderConfigById,
} from '../../utils/model/providerConfig.js'
import { useAppState, useSetAppState } from '../../state/AppState.js'
import { updateSettingsForSource } from '../../utils/settings/settings.js'
import { modelDisplayString } from '../../utils/model/model.js'
import { isFastModeEnabled, isFastModeSupportedByModel } from '../../utils/fastMode.js'

type OllamaCommandView = 'status' | 'list' | 'pull' | 'pulling' | 'rm' | 'start' | 'install' | 'recommend'

function OllamaStatusView({ onDone }: { onDone: () => void }) {
  const [status, setStatus] = React.useState<OllamaStatus | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      const s = await getOllamaStatus()
      if (mounted) {
        setStatus(s)
        setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return <Text>Checking Ollama status...</Text>
  }

  if (!status) {
    return <Text color="red">Failed to check Ollama status</Text>
  }

  return (
    <Box flexDirection="column">
      <Text bold>Ollama Status</Text>
      <Newline />
      <Text>
        Installed: {status.installed ? chalk.green('Yes') : chalk.red('No')}
      </Text>
      <Text>
        Running: {status.running ? chalk.green('Yes') : chalk.yellow('No')}
      </Text>
      {status.version && <Text>Version: {status.version}</Text>}
      <Text>Base URL: {status.baseUrl}</Text>
      <Text>Models available: {status.modelCount}</Text>
      <Newline />
      {!status.installed && (
        <>
          <Text color="yellow">Ollama is not installed.</Text>
          <Text>Run /ollama install for installation instructions.</Text>
          <Newline />
        </>
      )}
      {status.installed && !status.running && (
        <>
          <Text color="yellow">Ollama is not running.</Text>
          <Text>Run /ollama start to start the Ollama service.</Text>
          <Newline />
        </>
      )}
      {status.installed && status.running && (
        <Text color="cyan">
          Ollama is ready! Run /ollama list to see available models.
        </Text>
      )}
    </Box>
  )
}

function OllamaListView({ onDone }: { onDone: (result?: string) => void }) {
  const [models, setModels] = React.useState<OllamaModel[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      const m = await listOllamaModels()
      if (mounted) {
        setModels(m)
        setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return <Text>Loading models...</Text>
  }

  return (
    <Box flexDirection="column">
      <Text bold>Local Ollama Models</Text>
      <Newline />
      {models.length === 0 ? (
        <>
          <Text color="yellow">No models found.</Text>
          <Text>Run /ollama pull {'<model>'} to download a model.</Text>
          <Text>Run /ollama recommend for recommended models.</Text>
        </>
      ) : (
        models.map(model => (
          <Box key={model.name} flexDirection="column">
            <Text>
              {chalk.cyan(model.name)}
              {model.details?.parameter_size
                ? ` (${model.details.parameter_size})`
                : ''}
            </Text>
            <Text dimColor>
              Size: {(model.size / (1024 * 1024 * 1024)).toFixed(2)} GB
              {model.details?.quantization_level
                ? ` · ${model.details.quantization_level}`
                : ''}
            </Text>
          </Box>
        ))
      )}
    </Box>
  )
}

function OllamaPullView({
  modelName,
  onDone,
}: {
  modelName?: string
  onDone: (result?: string) => void
}) {
  const [inputModel, setInputModel] = React.useState(modelName ?? '')
  const [pulling, setPulling] = React.useState(false)
  const [progress, setProgress] = React.useState<{
    status: string
    percent?: number
  } | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const startPull = React.useCallback(async () => {
    if (!inputModel.trim()) return
    setPulling(true)
    setError(null)
    setProgress({ status: 'Starting download...' })

    try {
      const success = await pullOllamaModel(inputModel.trim(), p => {
        setProgress({
          status: p.status,
          percent: p.percent,
        })
      })

      if (success) {
        onDone(chalk.green(`Successfully pulled ${inputModel}`))
      } else {
        setError(`Failed to pull ${inputModel}`)
        setPulling(false)
      }
    } catch (err) {
      setError(String(err))
      setPulling(false)
    }
  }, [inputModel, onDone])

  React.useEffect(() => {
    if (modelName && modelName.trim()) {
      void startPull()
    }
  }, [])

  useInput((input, key) => {
    if (pulling) return
    if (key.return) {
      void startPull()
      return
    }
    if (input === '\u001b') {
      onDone()
      return
    }
    if (key.backspace || key.delete) {
      setInputModel(prev => prev.slice(0, -1))
    } else if (input && !key.ctrl && !key.meta) {
      setInputModel(prev => prev + input)
    }
  })

  if (pulling) {
    return (
      <Box flexDirection="column">
        <Text bold>Pulling model: {inputModel}</Text>
        <Newline />
        <Text>{progress?.status ?? 'Downloading...'}</Text>
        {progress?.percent !== undefined && (
          <Text>Progress: {progress.percent}%</Text>
        )}
      </Box>
    )
  }

  return (
    <Box flexDirection="column">
      <Text bold>Pull Ollama Model</Text>
      <Newline />
      <Text>Enter model name: {inputModel}<Text color="cyan">█</Text></Text>
      <Newline />
      <Text dimColor>Examples: llama3.2, phi3, gemma2, mistral</Text>
      <Text dimColor>Press Enter to start download, Esc to cancel</Text>
      {error && <Text color="red">{error}</Text>}
    </Box>
  )
}

function OllamaRemoveView({
  modelName,
  onDone,
}: {
  modelName?: string
  onDone: (result?: string) => void
}) {
  const [models, setModels] = React.useState<OllamaModel[]>([])
  const [selectedIndex, setSelectedIndex] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [removing, setRemoving] = React.useState(false)

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      const m = await listOllamaModels()
      if (mounted) {
        setModels(m)
        setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  useInput((_input, key) => {
    if (loading || removing) return
    if (key.upArrow) {
      setSelectedIndex(prev => Math.max(0, prev - 1))
    } else if (key.downArrow) {
      setSelectedIndex(prev => Math.min(models.length - 1, prev + 1))
    } else if (key.return) {
      if (models[selectedIndex]) {
        setRemoving(true)
        ;(async () => {
          const success = await removeOllamaModel(models[selectedIndex]!.name)
          if (success) {
            onDone(chalk.green(`Removed ${models[selectedIndex]!.name}`))
          } else {
            onDone(chalk.red(`Failed to remove ${models[selectedIndex]!.name}`))
          }
        })()
      }
    } else if (_input === '\u001b') {
      onDone()
    }
  })

  if (loading) {
    return <Text>Loading models...</Text>
  }

  if (models.length === 0) {
    return <Text color="yellow">No models to remove</Text>
  }

  return (
    <Box flexDirection="column">
      <Text bold>Remove Model (select with ↑↓, Enter to remove)</Text>
      <Newline />
      {models.map((model, index) => (
        <Text key={model.name}>
          {index === selectedIndex ? chalk.cyan('> ') : '  '}
          {model.name}
        </Text>
      ))}
    </Box>
  )
}

function OllamaStartView({ onDone }: { onDone: (result?: string) => void }) {
  const [starting, setStarting] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const success = await startOllamaService()
        if (mounted) {
          if (success) {
            onDone(chalk.green('Ollama service started successfully'))
          } else {
            setError('Failed to start Ollama service')
          }
          setStarting(false)
        }
      } catch (err) {
        if (mounted) {
          setError(String(err))
          setStarting(false)
        }
      }
    })()
    return () => {
      mounted = false
    }
  }, [onDone])

  if (starting) {
    return <Text>Starting Ollama service...</Text>
  }

  return error ? <Text color="red">{error}</Text> : null
}

function OllamaInstallView({ onDone }: { onDone: () => void }) {
  const instructions = getOllamaInstallInstructions()

  return (
    <Box flexDirection="column">
      <Text bold>Install Ollama</Text>
      <Newline />
      {instructions.map((line, i) => (
        <Text key={i}>{line}</Text>
      ))}
    </Box>
  )
}

function OllamaRecommendView({ onDone }: { onDone: () => void }) {
  const recommended = getRecommendedLocalModels()

  return (
    <Box flexDirection="column">
      <Text bold>Recommended Local Models</Text>
      <Newline />
      {recommended.map(model => (
        <Box key={model.name} flexDirection="column">
          <Text>
            {chalk.cyan(model.name)}
            {model.recommended ? chalk.green(' ★ Recommended') : ''}
          </Text>
          <Text dimColor>{model.description}</Text>
          <Text dimColor>Size: {model.size}</Text>
          <Newline />
        </Box>
      ))}
      <Text dimColor>
        Use /ollama pull {'<model>'} to download a model
      </Text>
    </Box>
  )
}

function SetOllamaProvider({
  onDone,
}: {
  onDone: (result?: string, options?: { display?: CommandResultDisplay }) => void
}) {
  const setAppState = useSetAppState()
  const mainLoopModel = useAppState(state => state.mainLoopModel)
  const mainLoopModelForSession = useAppState(
    state => state.mainLoopModelForSession,
  )

  React.useEffect(() => {
    const previousStoredProviderId =
      getActiveProviderConfig().id ?? 'firstParty'
    const providerId = 'ollama'

    updateSettingsForSource('userSettings', {
      provider: normalizeProviderSettingValue(providerId),
    })

    const nextModel = getSuggestedModelForProvider(providerId, mainLoopModel)
    let wasFastModeDisabled = false

    setAppState(prev => {
      wasFastModeDisabled =
        isFastModeEnabled() &&
        !isFastModeSupportedByModel(nextModel) &&
        !!prev.fastMode

      return {
        ...prev,
        mainLoopModel: nextModel,
        mainLoopModelForSession: null,
        ...(wasFastModeDisabled ? { fastMode: false } : {}),
      }
    })

    let message = 'Set provider to Ollama (Local)'
    message += ` · Model set to ${modelDisplayString(nextModel)}`
    if (wasFastModeDisabled) {
      message += ' · Fast mode disabled (not supported by this model)'
    }

    onDone(message, { display: 'system' })
  }, [onDone, setAppState, mainLoopModel, mainLoopModelForSession])

  return <Text>Switching to Ollama provider...</Text>
}

export default function OllamaCommand({
  args,
  onDone,
}: LocalJSXCommandCall) {
  const [view, setView] = React.useState<OllamaCommandView>('status')
  const [modelArg, setModelArg] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    const trimmed = args.trim()
    if (!trimmed) {
      setView('status')
      return
    }

    const parts = trimmed.split(/\s+/)
    const command = parts[0]?.toLowerCase()
    const modelName = parts.slice(1).join(' ')

    switch (command) {
      case 'status':
        setView('status')
        break
      case 'list':
      case 'ls':
        setView('list')
        break
      case 'pull':
      case 'download':
        setView('pull')
        setModelArg(modelName || undefined)
        break
      case 'rm':
      case 'remove':
      case 'delete':
        setView('rm')
        setModelArg(modelName || undefined)
        break
      case 'start':
      case 'serve':
        setView('start')
        break
      case 'install':
        setView('install')
        break
      case 'recommend':
      case 'rec':
        setView('recommend')
        break
      case 'use':
      case 'set':
        return <SetOllamaProvider onDone={onDone} />
      default:
        setView('status')
    }
  }, [args, onDone])

  const handleDone = React.useCallback(
    (result?: string) => {
      onDone(result, result ? { display: 'system' } : undefined)
    },
    [onDone],
  )

  switch (view) {
    case 'status':
      return <OllamaStatusView onDone={handleDone} />
    case 'list':
      return <OllamaListView onDone={handleDone} />
    case 'pull':
      return <OllamaPullView modelName={modelArg} onDone={handleDone} />
    case 'rm':
      return <OllamaRemoveView modelName={modelArg} onDone={handleDone} />
    case 'start':
      return <OllamaStartView onDone={handleDone} />
    case 'install':
      return <OllamaInstallView onDone={handleDone} />
    case 'recommend':
      return <OllamaRecommendView onDone={handleDone} />
    default:
      return <OllamaStatusView onDone={handleDone} />
  }
}
