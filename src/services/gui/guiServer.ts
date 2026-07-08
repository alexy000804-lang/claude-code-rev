import { createServer, IncomingMessage, ServerResponse } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'
import { logError } from '../../utils/log.js'
import { logForDebugging } from '../../utils/debug.js'

type GUIServerOptions = {
  port?: number
  host?: string
}

type MessageHandler = (message: any, ws: WebSocket) => void

export class GUIServer {
  private port: number
  private host: string
  private httpServer: ReturnType<typeof createServer> | null = null
  private wss: WebSocketServer | null = null
  private messageHandlers: Map<string, MessageHandler> = new Map()
  private clients: Set<WebSocket> = new Set()

  constructor(options: GUIServerOptions = {}) {
    this.port = options.port ?? 3000
    this.host = options.host ?? '127.0.0.1'
  }

  getPort(): number {
    return this.port
  }

  getHost(): string {
    return this.host
  }

  getUrl(): string {
    return `http://${this.host}:${this.port}`
  }

  on(event: string, handler: MessageHandler): void {
    this.messageHandlers.set(event, handler)
  }

  broadcast(message: any): void {
    const data = JSON.stringify(message)
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data)
      }
    }
  }

  sendTo(ws: WebSocket, message: any): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message))
    }
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.httpServer = createServer((req, res) => {
        this.handleHttpRequest(req, res).catch(err => {
          logError(err)
          res.writeHead(500)
          res.end('Internal Server Error')
        })
      })

      this.wss = new WebSocketServer({ server: this.httpServer })

      this.wss.on('connection', ws => {
        this.clients.add(ws)
        logForDebugging('gui-server', 'New GUI client connected')

        ws.on('message', data => {
          try {
            const message = JSON.parse(data.toString())
            const handler = this.messageHandlers.get(message.type)
            if (handler) {
              handler(message, ws)
            }
          } catch (err) {
            logError(err)
          }
        })

        ws.on('close', () => {
          this.clients.delete(ws)
          logForDebugging('gui-server', 'GUI client disconnected')
        })

        ws.onerror = err => {
          logError(err)
        }
      })

      this.httpServer.listen(this.port, this.host, () => {
        logForDebugging('gui-server', `GUI server started on ${this.getUrl()}`)
        resolve()
      })

      this.httpServer.on('error', err => {
        reject(err)
      })
    })
  }

  async stop(): Promise<void> {
    return new Promise(resolve => {
      for (const client of this.clients) {
        client.close()
      }
      this.clients.clear()

      if (this.wss) {
        this.wss.close()
        this.wss = null
      }

      if (this.httpServer) {
        this.httpServer.close(() => resolve())
        this.httpServer = null
      } else {
        resolve()
      }
    })
  }

  private async handleHttpRequest(
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    const url = req.url ?? '/'

    if (url === '/' || url === '/index.html') {
      this.serveHTML(res)
      return
    }

    if (url === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ status: 'ok' }))
      return
    }

    res.writeHead(404)
    res.end('Not Found')
  }

  private serveHTML(res: ServerResponse): void {
    const guiDir = join(__dirname, '..', 'gui')
    const indexPath = join(guiDir, 'index.html')

    let html: string
    if (existsSync(indexPath)) {
      html = readFileSync(indexPath, 'utf-8')
    } else {
      html = this.getFallbackHTML()
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(html)
  }

  private getFallbackHTML(): string {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Claude Code - Local AI</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0f0f0f;
      color: #e0e0e0;
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .header {
      background: #1a1a2e;
      padding: 12px 20px;
      border-bottom: 1px solid #2a2a4a;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .header h1 {
      font-size: 18px;
      font-weight: 600;
      color: #00d4ff;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      background: #1e3a1e;
      color: #4ade80;
    }
    .status-badge::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #4ade80;
    }
    .status-badge.offline {
      background: #3a1e1e;
      color: #f87171;
    }
    .status-badge.offline::before {
      background: #f87171;
    }
    .main {
      flex: 1;
      display: flex;
      overflow: hidden;
    }
    .sidebar {
      width: 280px;
      background: #16162a;
      border-right: 1px solid #2a2a4a;
      display: flex;
      flex-direction: column;
    }
    .sidebar-section {
      padding: 16px;
      border-bottom: 1px solid #2a2a4a;
    }
    .sidebar-section h3 {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #888;
      margin-bottom: 12px;
    }
    .provider-card {
      background: #1a1a2e;
      border: 1px solid #2a2a4a;
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 8px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .provider-card:hover {
      border-color: #00d4ff;
    }
    .provider-card.active {
      border-color: #00d4ff;
      background: #1a2a3a;
    }
    .provider-name {
      font-weight: 600;
      margin-bottom: 4px;
    }
    .provider-info {
      font-size: 12px;
      color: #888;
    }
    .chat-container {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .messages {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
    }
    .message {
      max-width: 80%;
      margin-bottom: 16px;
      padding: 12px 16px;
      border-radius: 12px;
      line-height: 1.5;
    }
    .message.user {
      background: #00d4ff20;
      margin-left: auto;
      border-bottom-right-radius: 4px;
    }
    .message.assistant {
      background: #2a2a4a;
      margin-right: auto;
      border-bottom-left-radius: 4px;
    }
    .message-role {
      font-size: 11px;
      color: #888;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .input-area {
      padding: 16px;
      border-top: 1px solid #2a2a4a;
      background: #16162a;
    }
    .input-wrapper {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }
    textarea {
      flex: 1;
      background: #1a1a2e;
      border: 1px solid #2a2a4a;
      border-radius: 8px;
      color: #e0e0e0;
      padding: 12px;
      font-size: 14px;
      resize: none;
      min-height: 60px;
      max-height: 200px;
      font-family: inherit;
    }
    textarea:focus {
      outline: none;
      border-color: #00d4ff;
    }
    .send-btn {
      background: #00d4ff;
      color: #0f0f0f;
      border: none;
      border-radius: 8px;
      padding: 12px 24px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .send-btn:hover {
      background: #00b8e6;
    }
    .send-btn:disabled {
      background: #333;
      color: #666;
      cursor: not-allowed;
    }
    .model-selector {
      width: 100%;
      padding: 8px;
      background: #1a1a2e;
      border: 1px solid #2a2a4a;
      border-radius: 6px;
      color: #e0e0e0;
      font-size: 13px;
    }
    .model-selector:focus {
      outline: none;
      border-color: #00d4ff;
    }
    .ollama-status {
      padding: 12px;
      background: #1a2a1a;
      border-radius: 8px;
      margin-bottom: 12px;
    }
    .ollama-status h4 {
      color: #4ade80;
      font-size: 13px;
      margin-bottom: 8px;
    }
    .ollama-status p {
      font-size: 12px;
      color: #888;
      margin-bottom: 4px;
    }
    .toolbar {
      display: flex;
      gap: 8px;
      padding: 8px 16px;
      background: #1a1a2e;
      border-bottom: 1px solid #2a2a4a;
    }
    .toolbar-btn {
      background: transparent;
      border: 1px solid #2a2a4a;
      color: #888;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .toolbar-btn:hover {
      border-color: #00d4ff;
      color: #00d4ff;
    }
    .loading {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 2px solid #2a2a4a;
      border-radius: 50%;
      border-top-color: #00d4ff;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .typing-indicator {
      display: flex;
      gap: 4px;
      padding: 12px 16px;
    }
    .typing-dot {
      width: 8px;
      height: 8px;
      background: #888;
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out both;
    }
    .typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .typing-dot:nth-child(2) { animation-delay: -0.16s; }
    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🧠 Claude Code - Local AI</h1>
    <div id="status-badge" class="status-badge">Connecting...</div>
  </div>
  <div class="main">
    <div class="sidebar">
      <div class="sidebar-section">
        <h3>Local AI Engine</h3>
        <div id="ollama-status" class="ollama-status">
          <h4>Ollama</h4>
          <p>Status: Checking...</p>
          <p>Models: --</p>
        </div>
      </div>
      <div class="sidebar-section">
        <h3>Model</h3>
        <select id="model-selector" class="model-selector">
          <option>Loading models...</option>
        </select>
      </div>
      <div class="sidebar-section">
        <h3>Providers</h3>
        <div class="provider-card active">
          <div class="provider-name">Ollama (Local)</div>
          <div class="provider-info">Fully offline, private</div>
        </div>
        <div class="provider-card">
          <div class="provider-name">Anthropic API</div>
          <div class="provider-info">Cloud-based, Claude models</div>
        </div>
      </div>
    </div>
    <div class="chat-container">
      <div class="toolbar">
        <button class="toolbar-btn" onclick="clearChat()">Clear</button>
        <button class="toolbar-btn" onclick="toggleTerminal()">Terminal</button>
        <button class="toolbar-btn" onclick="showOllamaManager()">Ollama</button>
      </div>
      <div id="messages" class="messages">
        <div class="message assistant">
          <div class="message-role">Assistant</div>
          <div class="message-content">
            👋 欢迎使用 Claude Code - Local AI 版本！<br><br>
            我是您的本地AI助手，所有推理都在您的设备上运行，完全离线且隐私安全。<br><br>
            请确保 Ollama 已安装并正在运行，然后选择一个模型开始对话。
          </div>
        </div>
      </div>
      <div class="input-area">
        <div class="input-wrapper">
          <textarea id="user-input" placeholder="输入您的问题..." rows="2"></textarea>
          <button id="send-btn" class="send-btn" onclick="sendMessage()">发送</button>
        </div>
      </div>
    </div>
  </div>

  <script>
    let ws = null;
    let isConnected = false;

    function connectWebSocket() {
      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(protocol + '//' + location.host);

      ws.onopen = function() {
        isConnected = true;
        updateStatus('Connected', false);
        requestOllamaStatus();
        requestModelList();
      };

      ws.onmessage = function(event) {
        const message = JSON.parse(event.data);
        handleMessage(message);
      };

      ws.onclose = function() {
        isConnected = false;
        updateStatus('Disconnected', true);
        setTimeout(connectWebSocket, 3000);
      };

      ws.onerror = function() {
        isConnected = false;
        updateStatus('Connection Error', true);
      };
    }

    function updateStatus(text, offline) {
      const badge = document.getElementById('status-badge');
      badge.textContent = text;
      badge.className = 'status-badge' + (offline ? ' offline' : '');
    }

    function handleMessage(message) {
      switch(message.type) {
        case 'ollama-status':
          updateOllamaStatus(message.data);
          break;
        case 'model-list':
          updateModelList(message.data);
          break;
        case 'chat-response':
          addMessage('assistant', message.content);
          break;
        case 'chat-stream':
          appendToLastMessage(message.content);
          break;
        case 'error':
          addMessage('assistant', '❌ ' + message.message);
          break;
      }
    }

    function requestOllamaStatus() {
      if (ws && isConnected) {
        ws.send(JSON.stringify({ type: 'get-ollama-status' }));
      }
    }

    function requestModelList() {
      if (ws && isConnected) {
        ws.send(JSON.stringify({ type: 'list-models' }));
      }
    }

    function updateOllamaStatus(status) {
      const el = document.getElementById('ollama-status');
      el.innerHTML = \`
        <h4 style="color: \${status.installed ? (status.running ? '#4ade80' : '#fbbf24') : '#f87171'}">
          Ollama
        </h4>
        <p>Status: \${status.installed ? (status.running ? 'Running ✓' : 'Installed (not running)') : 'Not installed'}</p>
        <p>Models: \${status.modelCount || 0}</p>
        \${status.version ? '<p>Version: ' + status.version + '</p>' : ''}
      \`;
    }

    function updateModelList(models) {
      const selector = document.getElementById('model-selector');
      if (!models || models.length === 0) {
        selector.innerHTML = '<option>No models available</option>';
        return;
      }
      selector.innerHTML = models.map(m => 
        '<option value="' + m.name + '">' + m.name + 
        (m.details?.parameter_size ? ' (' + m.details.parameter_size + ')' : '') + 
        '</option>'
      ).join('');
    }

    function addMessage(role, content) {
      const messagesDiv = document.getElementById('messages');
      const msgDiv = document.createElement('div');
      msgDiv.className = 'message ' + role;
      msgDiv.innerHTML = \`
        <div class="message-role">\${role === 'user' ? 'You' : 'Assistant'}</div>
        <div class="message-content">\${content}</div>
      \`;
      messagesDiv.appendChild(msgDiv);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    function appendToLastMessage(content) {
      const messagesDiv = document.getElementById('messages');
      const lastMsg = messagesDiv.querySelector('.message.assistant:last-child .message-content');
      if (lastMsg) {
        lastMsg.textContent += content;
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
      } else {
        addMessage('assistant', content);
      }
    }

    function sendMessage() {
      const input = document.getElementById('user-input');
      const content = input.value.trim();
      if (!content || !isConnected) return;

      addMessage('user', content);
      input.value = '';

      const model = document.getElementById('model-selector').value;
      ws.send(JSON.stringify({
        type: 'send-chat',
        content: content,
        model: model
      }));

      const messagesDiv = document.getElementById('messages');
      const typingDiv = document.createElement('div');
      typingDiv.className = 'message assistant';
      typingDiv.innerHTML = \`
        <div class="message-role">Assistant</div>
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      \`;
      messagesDiv.appendChild(typingDiv);
      messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    function clearChat() {
      document.getElementById('messages').innerHTML = '';
    }

    function toggleTerminal() {
      alert('Terminal mode - coming soon!');
    }

    function showOllamaManager() {
      alert('Ollama Manager - coming soon!\\n\\nAvailable commands:\\n- /ollama status\\n- /ollama list\\n- /ollama pull <model>\\n- /ollama rm <model>\\n- /ollama recommend');
    }

    document.getElementById('user-input').addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    connectWebSocket();
  </script>
</body>
</html>
`
  }
}

export function createGUIServer(options?: GUIServerOptions): GUIServer {
  return new GUIServer(options)
}
