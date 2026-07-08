import { createGUIServer, GUIServer } from './guiServer.js'
import { getOllamaStatus, listOllamaModels } from '../../utils/ollama.js'
import { logError } from '../../utils/log.js'
import { logForDebugging } from '../../utils/debug.js'
import { WebSocket } from 'ws'

let guiServer: GUIServer | null = null

export async function startGUIServer(port: number = 3000): Promise<GUIServer> {
  const server = createGUIServer({ port })

  server.on('get-ollama-status', async (_msg, ws) => {
    try {
      const status = await getOllamaStatus()
      server.sendTo(ws, { type: 'ollama-status', data: status })
    } catch (err) {
      logError(err)
      server.sendTo(ws, { type: 'error', message: String(err) })
    }
  })

  server.on('list-models', async (_msg, ws) => {
    try {
      const models = await listOllamaModels()
      server.sendTo(ws, { type: 'model-list', data: models })
    } catch (err) {
      logError(err)
      server.sendTo(ws, { type: 'error', message: String(err) })
    }
  })

  server.on('send-chat', async (msg, ws) => {
    try {
      logForDebugging('gui', `Chat message: ${msg.content}`)
      const { createOllamaClient } = await import('../api/ollamaClient.js')
      const client = createOllamaClient({
        baseURL: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
        apiKey: 'local',
      })

      let fullResponse = ''
      const stream = client.messages.create({
        model: msg.model || 'llama3.2',
        max_tokens: 1024,
        messages: [{ role: 'user', content: msg.content }],
        stream: true,
      })

      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          fullResponse += event.delta.text
          server.sendTo(ws, {
            type: 'chat-stream',
            content: event.delta.text,
          })
        }
      }

      server.sendTo(ws, { type: 'chat-done', content: fullResponse })
    } catch (err) {
      logError(err)
      server.sendTo(ws, { type: 'error', message: String(err) })
    }
  })

  await server.start()
  guiServer = server
  return server
}

export async function stopGUIServer(): Promise<void> {
  if (guiServer) {
    await guiServer.stop()
    guiServer = null
  }
}

export function getGUIServer(): GUIServer | null {
  return guiServer
}
