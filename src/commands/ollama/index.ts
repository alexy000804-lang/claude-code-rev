import type { Command } from '../../commands.js'
import { shouldInferenceConfigCommandBeImmediate } from '../../utils/immediateCommand.js'
import { isOllamaInstalled } from '../../utils/ollama.js'

export default {
  type: 'local-jsx',
  name: 'ollama',
  get description() {
    return `Manage local Ollama models (${isOllamaInstalled() ? 'installed' : 'not installed'})`
  },
  argumentHint: '[status|list|pull|rm|start]',
  get immediate() {
    return shouldInferenceConfigCommandBeImmediate()
  },
  load: () => import('./ollama.js'),
} satisfies Command
