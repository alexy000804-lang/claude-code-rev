import { z } from 'zod/v4'
import { buildTool, type Tool, type ToolUseContext } from '../../Tool.js'
import { getAndroidInfo, isAndroid, isTermux } from '../../utils/android/androidDetector.js'
import {
  getAndroidMemoryInfo,
  getAndroidBatteryLevel,
  isAndroidCharging,
  getAndroidNetworkInfo,
  getAndroidCpuInfo,
  getAndroidEnvironmentSuggestions,
} from '../../utils/android/androidUtils.js'
import { selfImprover } from '../../utils/android/selfImprover.js'

const inputSchema = z.object({
  action: z.enum([
    'get_device_info',
    'get_memory_info',
    'get_battery_info',
    'get_network_info',
    'get_cpu_info',
    'get_environment_suggestions',
    'get_performance_recommendations',
    'optimize_performance',
    'get_learning_model',
    'update_learning_model',
  ]),
  parameters: z.record(z.string(), z.unknown()).optional(),
})

type Input = z.infer<typeof inputSchema>

function formatDeviceInfo(): string {
  const info = getAndroidInfo()
  
  const lines = []
  
  lines.push('=== Device Information ===')
  lines.push(`Platform: ${info.isTermux ? 'Termux' : 'Android'}`)
  lines.push(`Android Version: ${info.androidVersion || 'Unknown'}`)
  lines.push(`API Level: ${info.apiLevel || 'Unknown'}`)
  lines.push(`Architecture: ${info.cpuArchitecture}`)
  
  if (info.manufacturer && info.model) {
    lines.push(`Device: ${info.manufacturer} ${info.model}`)
  }
  
  if (info.termuxVersion) {
    lines.push(`Termux Version: ${info.termuxVersion}`)
  }
  
  lines.push(`Is Emulator: ${info.isEmulator ? 'Yes' : 'No'}`)
  
  if (info.displaySize) {
    lines.push(`Display: ${info.displaySize.width}x${info.displaySize.height}`)
  }
  
  if (info.screenDensity) {
    lines.push(`Screen Density: ${info.screenDensity} dpi`)
  }
  
  lines.push('')
  lines.push('Available Tools:')
  if (info.availableTools.length > 0) {
    lines.push(`  ${info.availableTools.join(', ')}`)
  } else {
    lines.push('  None detected')
  }
  
  return lines.join('\n')
}

function formatMemoryInfo(): string {
  const info = getAndroidMemoryInfo()
  
  if (!info) {
    return 'Memory information not available'
  }
  
  const lines = []
  lines.push('=== Memory Information ===')
  lines.push(`Total Memory: ${info.totalMB} MB`)
  lines.push(`Available Memory: ${info.availableMB} MB`)
  lines.push(`Used Memory: ${info.usedPercent}%`)
  
  const status = info.usedPercent > 85 ? 'CRITICAL' : info.usedPercent > 70 ? 'HIGH' : 'NORMAL'
  lines.push(`Status: ${status}`)
  
  return lines.join('\n')
}

function formatBatteryInfo(): string {
  const level = getAndroidBatteryLevel()
  const charging = isAndroidCharging()
  
  const lines = []
  lines.push('=== Battery Information ===')
  
  if (level !== null) {
    lines.push(`Battery Level: ${level}%`)
    
    const status = level < 20 ? 'CRITICAL' : level < 40 ? 'LOW' : level < 60 ? 'MEDIUM' : 'HIGH'
    lines.push(`Status: ${status}`)
  } else {
    lines.push('Battery Level: Not available')
  }
  
  lines.push(`Charging: ${charging ? 'Yes' : 'No'}`)
  
  return lines.join('\n')
}

function formatNetworkInfo(): string {
  const info = getAndroidNetworkInfo()
  
  const lines = []
  lines.push('=== Network Information ===')
  lines.push(`Connected: ${info.isConnected ? 'Yes' : 'No'}`)
  lines.push(`Network Type: ${info.networkType || 'Unknown'}`)
  lines.push(`IP Address: ${info.ipAddress || 'Unknown'}`)
  
  if (!info.isConnected) {
    lines.push('')
    lines.push('Note: Offline mode may affect some features')
  }
  
  return lines.join('\n')
}

function formatCpuInfo(): string {
  const info = getAndroidCpuInfo()
  
  if (!info) {
    return 'CPU information not available'
  }
  
  const lines = []
  lines.push('=== CPU Information ===')
  lines.push(`Model: ${info.model}`)
  lines.push(`Cores: ${info.cores}`)
  
  return lines.join('\n')
}

function formatEnvironmentSuggestions(): string {
  const suggestions = getAndroidEnvironmentSuggestions()
  
  const lines = []
  lines.push('=== Environment Suggestions ===')
  
  if (suggestions.length > 0) {
    for (const suggestion of suggestions) {
      lines.push(`• ${suggestion}`)
    }
  } else {
    lines.push('All required tools are installed.')
  }
  
  return lines.join('\n')
}

function formatPerformanceRecommendations(): string {
  const recommendations = selfImprover.getPerformanceRecommendations()
  
  const lines = []
  lines.push('=== Performance Recommendations ===')
  
  if (recommendations.length > 0) {
    for (const rec of recommendations) {
      lines.push(`• ${rec}`)
    }
  } else {
    lines.push('No performance issues detected.')
  }
  
  return lines.join('\n')
}

function formatLearningModel(): string {
  const model = selfImprover.getModel()
  
  const lines = []
  lines.push('=== Learning Model ===')
  
  lines.push('User Preferences:')
  lines.push(`  Languages: ${model.userPreferences.preferredLanguages.join(', ')}`)
  lines.push(`  Tools: ${model.userPreferences.preferredTools.join(', ')}`)
  lines.push(`  Code Style: ${model.userPreferences.codeStyle}`)
  lines.push(`  Indentation: ${model.userPreferences.indentation} (${model.userPreferences.indentSize})`)
  
  lines.push('')
  lines.push('Environment Optimizations:')
  lines.push(`  Memory Threshold: ${model.environmentOptimizations.memoryThreshold}%`)
  lines.push(`  Battery Threshold: ${model.environmentOptimizations.batteryThreshold}%`)
  lines.push(`  Preferred Models: ${model.environmentOptimizations.preferredModels.join(', ')}`)
  
  lines.push('')
  lines.push('Tool Effectiveness:')
  const effectiveness = Object.entries(model.toolEffectiveness)
  if (effectiveness.length > 0) {
    for (const [tool, stats] of effectiveness) {
      lines.push(`  ${tool}: ${stats.successRate.toFixed(0)}% success (${stats.usageCount} uses)`)
    }
  } else {
    lines.push('  No data yet')
  }
  
  return lines.join('\n')
}

async function handleAction(action: Input['action'], parameters?: Record<string, unknown>): Promise<string> {
  switch (action) {
    case 'get_device_info':
      return formatDeviceInfo()
    
    case 'get_memory_info':
      return formatMemoryInfo()
    
    case 'get_battery_info':
      return formatBatteryInfo()
    
    case 'get_network_info':
      return formatNetworkInfo()
    
    case 'get_cpu_info':
      return formatCpuInfo()
    
    case 'get_environment_suggestions':
      return formatEnvironmentSuggestions()
    
    case 'get_performance_recommendations':
      return formatPerformanceRecommendations()
    
    case 'optimize_performance':
      require('../../utils/android/androidUtils.js').optimizeAndroidPerformance()
      return 'Performance optimization applied. System resources will be conserved.'
    
    case 'get_learning_model':
      return formatLearningModel()
    
    case 'update_learning_model':
      if (parameters) {
        if ('userPreferences' in parameters) {
          selfImprover.updateUserPreferences(parameters.userPreferences as Record<string, unknown>)
        }
        if ('environmentOptimizations' in parameters) {
          selfImprover.updateEnvironmentOptimizations(parameters.environmentOptimizations as Record<string, unknown>)
        }
      }
      return 'Learning model updated.'
    
    default:
      return `Unknown action: ${action}`
  }
}

export const AndroidTool = buildTool({
  name: 'android',
  description: 'Access Android device information and self-improvement features. Use this tool to get device info, memory status, battery level, network status, performance recommendations, and manage the learning model.',
  inputSchema,
  maxResultSizeChars: 2000,
  
  async call(args, _context, _canUseTool, _parentMessage) {
    const result = await handleAction(args.action, args.parameters)
    return { data: result }
  },
  
  async prompt(_input, _options) {
    return 'Access Android device information and self-improvement features.'
  },
  
  isEnabled() {
    return isAndroid()
  },
  
  isReadOnly() {
    return true
  },
  
  isConcurrencySafe() {
    return true
  },
  
  userFacingName() {
    return 'Android'
  },
  
  renderToolUseMessage(input, _options) {
    return `Android: ${input.action}`
  },
  
  mapToolResultToToolResultBlockParam(content, toolUseID) {
    return {
      tool_use_id: toolUseID,
      content: [{ type: 'text' as const, text: String(content) }],
    }
  },
  
  renderToolResultMessage(content, _progressMessages, _options) {
    return String(content)
  },
  
  toAutoClassifierInput() {
    return ''
  },
})