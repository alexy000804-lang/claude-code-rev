import { startGUIServer } from './src/services/gui/guiMode.js'
import { getOllamaStatus, isOllamaInstalled } from './src/utils/ollama.js'
import { isAndroid, isTermux, getAndroidInfo } from './src/utils/android/androidDetector.js'
import chalk from 'chalk'
import pkg from './package.json'

async function main() {
  console.log(chalk.green('╔══════════════════════════════════════════════════════════╗'))
  console.log(chalk.green('║    Claude Code - Local AI GUI (Android Edition)        ║'))
  console.log(chalk.green('╚══════════════════════════════════════════════════════════╝'))
  console.log('')

  const info = getAndroidInfo()
  if (info.isAndroid) {
    console.log(chalk.blue(`Platform: ${info.isTermux ? 'Termux' : 'Android'}`))
    if (info.deviceModel) {
      console.log(chalk.blue(`Device: ${info.deviceModel}`))
    }
    console.log('')
  }

  console.log(chalk.yellow('Checking Ollama status...'))
  const ollamaStatus = await getOllamaStatus()

  if (ollamaStatus.installed) {
    const statusColor = ollamaStatus.running ? chalk.green : chalk.yellow
    console.log(statusColor(`Ollama: ${ollamaStatus.running ? 'Running' : 'Installed (not running)'}`))
    console.log(`  Models: ${ollamaStatus.modelCount}`)
    if (ollamaStatus.version) {
      console.log(`  Version: ${ollamaStatus.version}`)
    }
  } else {
    console.log(chalk.red('Ollama is not installed'))
    console.log(chalk.dim('  The GUI will still work, but you need Ollama for local AI.'))
    console.log(chalk.dim('  Run: pkg install ollama && ollama serve &'))
  }
  console.log('')

  const port = parseInt(process.env.GUI_PORT || '3000', 10)
  
  try {
    const server = await startGUIServer(port)
    console.log(chalk.green('✓ GUI Server started successfully!'))
    console.log('')
    console.log(chalk.cyan('🌐 Web Interface:'))
    console.log(`   ${server.getUrl()}`)
    console.log('')
    console.log(chalk.cyan('📱 On Android:'))
    console.log('   Open this URL in your browser or WebView')
    console.log('')
    console.log(chalk.dim('Press Ctrl+C to stop the server'))
    console.log('')

    process.on('SIGINT', async () => {
      console.log('')
      console.log(chalk.yellow('Shutting down...'))
      const { stopGUIServer } = await import('./src/services/gui/guiMode.js')
      await stopGUIServer()
      console.log(chalk.green('Goodbye!'))
      process.exit(0)
    })
  } catch (err) {
    console.error(chalk.red('Failed to start GUI server:'))
    console.error(chalk.red(String(err)))
    process.exit(1)
  }
}

void main()
