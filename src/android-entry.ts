import { getAndroidInfo, isAndroid, isTermux } from './utils/android/androidDetector.js'
import { 
  getAndroidHomeDir, 
  getAndroidClaudeDir, 
  getAndroidProjectsDir,
  optimizeAndroidPerformance,
  getAndroidEnvironmentSuggestions,
  getAndroidMemoryInfo,
  getAndroidBatteryLevel,
  getAndroidNetworkInfo,
  isAndroidCharging,
  getAndroidTerminalSize,
  getAndroidCpuInfo
} from './utils/android/androidUtils.js'
import { selfImprover } from './utils/android/selfImprover.js'
import {
  getOllamaStatus,
  getOllamaInstallInstructions,
  isOllamaInstalled,
} from './utils/ollama.js'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import chalk from 'chalk'
import pkg from '../package.json'

async function printAndroidBanner(): Promise<void> {
  const info = getAndroidInfo()
  
  console.log(chalk.green('╔══════════════════════════════════════════════════════════╗'))
  console.log(chalk.green('║          Claude Code - Android Edition                  ║'))
  console.log(chalk.green('╚══════════════════════════════════════════════════════════╝'))
  console.log('')
  
  console.log(chalk.blue(`Platform: ${info.isTermux ? 'Termux' : 'Android'}`))
  if (info.androidVersion) {
    console.log(chalk.blue(`Android Version: ${info.androidVersion}`))
  }
  if (info.apiLevel) {
    console.log(chalk.blue(`API Level: ${info.apiLevel}`))
  }
  if (info.manufacturer && info.model) {
    console.log(chalk.blue(`Device: ${info.manufacturer} ${info.model}`))
  }
  if (info.cpuArchitecture) {
    console.log(chalk.blue(`Architecture: ${info.cpuArchitecture}`))
  }
  if (info.termuxVersion) {
    console.log(chalk.blue(`Termux Version: ${info.termuxVersion}`))
  }
  
  const cpuInfo = getAndroidCpuInfo()
  if (cpuInfo) {
    console.log(chalk.blue(`CPU: ${cpuInfo.model} (${cpuInfo.cores} cores)`))
  }
  
  const memoryInfo = getAndroidMemoryInfo()
  if (memoryInfo) {
    console.log(chalk.blue(`Memory: ${memoryInfo.availableMB}/${memoryInfo.totalMB} MB (${memoryInfo.usedPercent}% used)`))
  }
  
  const batteryLevel = getAndroidBatteryLevel()
  if (batteryLevel !== null) {
    const charging = isAndroidCharging() ? ' ⚡' : ''
    console.log(chalk.blue(`Battery: ${batteryLevel}%${charging}`))
  }
  
  const networkInfo = getAndroidNetworkInfo()
  console.log(chalk.blue(`Network: ${networkInfo.isConnected ? 'Connected' : 'Disconnected'}${networkInfo.networkType ? ` (${networkInfo.networkType})` : ''}`))
  
  console.log('')
  
  const ollamaStatus = await getOllamaStatus()
  if (ollamaStatus.installed) {
    const statusColor = ollamaStatus.running ? chalk.green : chalk.yellow
    console.log(statusColor(`Ollama: ${ollamaStatus.running ? 'Running' : 'Installed'} (${ollamaStatus.modelCount} models)`))
    if (ollamaStatus.version) {
      console.log(chalk.blue(`  Version: ${ollamaStatus.version}`))
    }
  } else {
    console.log(chalk.yellow('Ollama: Not installed (local AI support available)'))
    console.log(chalk.dim('  Run /ollama install for setup instructions'))
  }
  console.log('')
  
  if (info.availableTools.length > 0) {
    console.log(chalk.yellow('Available tools:'))
    console.log(`  ${info.availableTools.join(', ')}`)
    console.log('')
  }
  
  const suggestions = getAndroidEnvironmentSuggestions()
  if (suggestions.length > 0) {
    console.log(chalk.yellow('Environment suggestions:'))
    for (const suggestion of suggestions) {
      console.log(`  • ${suggestion}`)
    }
    console.log('')
  }
  
  const recommendations = selfImprover.getPerformanceRecommendations()
  if (recommendations.length > 0) {
    console.log(chalk.cyan('Performance recommendations:'))
    for (const rec of recommendations) {
      console.log(`  • ${rec}`)
    }
    console.log('')
  }
  
  console.log(chalk.green('Ready to code! Type --help for available commands.'))
  console.log('')
}

function setupAndroidDirectories(): void {
  const dirs = [
    getAndroidClaudeDir(),
    getAndroidProjectsDir(),
    join(getAndroidClaudeDir(), 'projects'),
    join(getAndroidClaudeDir(), 'sessions'),
    join(getAndroidClaudeDir(), 'cache'),
  ]
  
  for (const dir of dirs) {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true })
    }
  }
}

function setupAndroidEnvironment(): void {
  optimizeAndroidPerformance()
  
  process.env.HOME = getAndroidHomeDir()
  process.env.XDG_CONFIG_HOME = join(getAndroidHomeDir(), '.config')
  process.env.XDG_DATA_HOME = join(getAndroidHomeDir(), '.local', 'share')
  process.env.XDG_CACHE_HOME = join(getAndroidHomeDir(), '.cache')
  process.env.CLAUDE_CODE_DIR = getAndroidClaudeDir()
  process.env.CLAUDE_CODE_PROJECTS_DIR = getAndroidProjectsDir()
  
  const terminalSize = getAndroidTerminalSize()
  process.env.COLUMNS = String(terminalSize.columns)
  process.env.LINES = String(terminalSize.rows)
}

async function runAndroidMain(): Promise<void> {
  const args = process.argv.slice(2)
  
  if (args.includes('--version') || args.includes('-v') || args.includes('-V')) {
    console.log(`${pkg.version} (Claude Code - Android Edition)`)
    return
  }
  
  if (args.includes('--help') || args.includes('-h')) {
    printAndroidHelp()
    return
  }
  
  if (args.includes('--info') || args.includes('-i')) {
    await printAndroidInfo()
    return
  }
  
  if (args.includes('--self-improve') || args.includes('-s')) {
    printSelfImprovementInfo()
    return
  }
  
  if (args.includes('--ollama-setup')) {
    printOllamaSetup()
    return
  }
  
  setupAndroidDirectories()
  setupAndroidEnvironment()
  
  await printAndroidBanner()
  
  try {
    const { main: cliMain } = await import('./main.js')
    await cliMain()
  } catch (error) {
    console.error(chalk.red('Error starting Claude Code:'))
    console.error(chalk.red(String(error)))
    
    console.log('\n' + chalk.yellow('Trying simplified mode...'))
    process.env.CLAUDE_CODE_SIMPLE = '1'
    
    try {
      const { main: cliMain } = await import('./main.js')
      await cliMain()
    } catch (simpleError) {
      console.error(chalk.red('Failed to start even in simplified mode:'))
      console.error(chalk.red(String(simpleError)))
    }
  }
}

function printAndroidHelp(): void {
  console.log(chalk.green('Claude Code - Android Edition'))
  console.log(`Version: ${pkg.version}`)
  console.log('')
  console.log(chalk.yellow('Usage:'))
  console.log('  claude [options] [prompt]')
  console.log('')
  console.log(chalk.yellow('Android-specific options:'))
  console.log('  --android         Force Android mode')
  console.log('  --info, -i        Show detailed Android device info')
  console.log('  --self-improve, -s Show self-improvement statistics')
  console.log('  --ollama-setup    Show Ollama setup instructions')
  console.log('')
  console.log(chalk.yellow('General options:'))
  console.log('  --version, -v     Show version')
  console.log('  --help, -h        Show this help')
  console.log('  --bare            Start in simplified mode')
  console.log('  --model <name>    Specify model to use')
  console.log('')
  console.log(chalk.yellow('Examples:'))
  console.log('  claude "Write a hello world in Python"')
  console.log('  claude --model claude-3-haiku-20240307')
  console.log('  claude --info')
  console.log('  claude --ollama-setup')
  console.log('')
}

async function printAndroidInfo(): Promise<void> {
  const info = getAndroidInfo()
  
  console.log(chalk.green('Detailed Android Device Information'))
  console.log('===================================')
  console.log('')
  
  console.log(chalk.blue('Basic:'))
  console.log(`  Is Android: ${info.isAndroid ? 'Yes' : 'No'}`)
  console.log(`  Is Termux: ${info.isTermux ? 'Yes' : 'No'}`)
  console.log(`  Architecture: ${info.cpuArchitecture}`)
  console.log('')
  
  console.log(chalk.blue('OS:'))
  console.log(`  Android Version: ${info.androidVersion || 'Unknown'}`)
  console.log(`  API Level: ${info.apiLevel || 'Unknown'}`)
  console.log(`  Termux Version: ${info.termuxVersion || 'Unknown'}`)
  console.log('')
  
  console.log(chalk.blue('Device:'))
  console.log(`  Manufacturer: ${info.manufacturer || 'Unknown'}`)
  console.log(`  Model: ${info.model || 'Unknown'}`)
  console.log(`  Is Emulator: ${info.isEmulator ? 'Yes' : 'No'}`)
  console.log('')
  
  console.log(chalk.blue('Display:'))
  console.log(`  Size: ${info.displaySize ? `${info.displaySize.width}x${info.displaySize.height}` : 'Unknown'}`)
  console.log(`  Density: ${info.screenDensity || 'Unknown'} dpi`)
  console.log('')
  
  const cpuInfo = getAndroidCpuInfo()
  console.log(chalk.blue('CPU:'))
  console.log(`  Cores: ${cpuInfo?.cores || 'Unknown'}`)
  console.log(`  Model: ${cpuInfo?.model || 'Unknown'}`)
  console.log('')
  
  const memoryInfo = getAndroidMemoryInfo()
  console.log(chalk.blue('Memory:'))
  console.log(`  Total: ${memoryInfo?.totalMB || 'Unknown'} MB`)
  console.log(`  Available: ${memoryInfo?.availableMB || 'Unknown'} MB`)
  console.log(`  Used: ${memoryInfo?.usedPercent || 'Unknown'}%`)
  console.log('')
  
  const batteryLevel = getAndroidBatteryLevel()
  console.log(chalk.blue('Battery:'))
  console.log(`  Level: ${batteryLevel !== null ? `${batteryLevel}%` : 'Unknown'}`)
  console.log(`  Charging: ${isAndroidCharging() ? 'Yes' : 'No'}`)
  console.log('')
  
  const networkInfo = getAndroidNetworkInfo()
  console.log(chalk.blue('Network:'))
  console.log(`  Connected: ${networkInfo.isConnected ? 'Yes' : 'No'}`)
  console.log(`  Type: ${networkInfo.networkType || 'Unknown'}`)
  console.log(`  IP Address: ${networkInfo.ipAddress || 'Unknown'}`)
  console.log('')
  
  const ollamaStatus = await getOllamaStatus()
  console.log(chalk.blue('Local AI (Ollama):'))
  console.log(`  Installed: ${ollamaStatus.installed ? 'Yes' : 'No'}`)
  console.log(`  Running: ${ollamaStatus.running ? 'Yes' : 'No'}`)
  if (ollamaStatus.version) {
    console.log(`  Version: ${ollamaStatus.version}`)
  }
  console.log(`  Base URL: ${ollamaStatus.baseUrl}`)
  console.log(`  Models: ${ollamaStatus.modelCount}`)
  console.log('')
  
  console.log(chalk.blue('Available Tools:'))
  if (info.availableTools.length > 0) {
    console.log(`  ${info.availableTools.join(', ')}`)
  } else {
    console.log('  None detected')
  }
  console.log('')
  
  console.log(chalk.blue('Directories:'))
  console.log(`  Home: ${getAndroidHomeDir()}`)
  console.log(`  Claude: ${getAndroidClaudeDir()}`)
  console.log(`  Projects: ${getAndroidProjectsDir()}`)
}

function printOllamaSetup(): void {
  console.log(chalk.green('Ollama Setup for Android'))
  console.log('=========================')
  console.log('')
  console.log(chalk.yellow('Ollama enables fully local AI on your device.'))
  console.log('')
  
  const instructions = getOllamaInstallInstructions()
  instructions.forEach(line => console.log(line))
  
  console.log('')
  console.log(chalk.green('After installing Ollama:'))
  console.log('  1. Start Ollama: ollama serve &')
  console.log('  2. Pull a model: ollama pull llama3.2')
  console.log('  3. In Claude Code: /ollama use')
  console.log('  4. Then: /model llama3.2')
  console.log('')
  console.log(chalk.cyan('For Termux users:'))
  console.log('  Use /ollama status - Check Ollama status')
  console.log('  Use /ollama list - List installed models')
  console.log('  Use /ollama pull <model> - Download a model')
  console.log('  Use /ollama recommend - See recommended models')
  console.log('')
}

function printSelfImprovementInfo(): void {
  const model = selfImprover.getModel()
  
  console.log(chalk.green('Self-Improvement Statistics'))
  console.log('============================')
  console.log('')
  
  console.log(chalk.blue('User Preferences:'))
  console.log(`  Preferred Languages: ${model.userPreferences.preferredLanguages.join(', ')}`)
  console.log(`  Preferred Tools: ${model.userPreferences.preferredTools.join(', ')}`)
  console.log(`  Code Style: ${model.userPreferences.codeStyle}`)
  console.log(`  Indentation: ${model.userPreferences.indentation} (${model.userPreferences.indentSize} spaces)`
)
  console.log(`  Max Lines Per File: ${model.userPreferences.maxLinesPerFile}`)
  console.log('')
  
  console.log(chalk.blue('Environment Optimizations:'))
  console.log(`  Memory Threshold: ${model.environmentOptimizations.memoryThreshold}%`)
  console.log(`  Battery Threshold: ${model.environmentOptimizations.batteryThreshold}%`)
  console.log(`  Network Quality: ${model.environmentOptimizations.networkQuality}`)
  console.log(`  Preferred Models: ${model.environmentOptimizations.preferredModels.join(', ')}`)
  console.log('')
  
  console.log(chalk.blue('Tool Effectiveness:'))
  const effectiveness = Object.entries(model.toolEffectiveness)
  if (effectiveness.length > 0) {
    for (const [tool, stats] of effectiveness) {
      console.log(`  ${tool}: ${stats.successRate.toFixed(2)}% success (${stats.usageCount} uses, avg ${stats.averageTime.toFixed(0)}ms)`)
    }
  } else {
    console.log('  No tool usage data yet')
  }
  console.log('')
  
  console.log(chalk.blue('Pending Improvements:'))
  const pending = selfImprover.getPendingImprovements()
  if (pending.length > 0) {
    for (const improvement of pending.slice(0, 5)) {
      console.log(`  [${improvement.type}] Score: ${improvement.score}`)
    }
  } else {
    console.log('  No pending improvements')
  }
  console.log('')
  
  console.log(chalk.blue('Recommended Model:'))
  console.log(`  ${selfImprover.suggestModel()}`)
}

export async function main(): Promise<void> {
  if (!isAndroid()) {
    console.log(chalk.yellow('Warning: Not running on Android, but using Android entry point'))
  }
  
  await runAndroidMain()
}

void main()