import type { ClientOptions } from '@anthropic-ai/sdk'
import {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from '@anthropic-ai/sdk/error'

type OllamaClientOptions = {
  baseURL?: string
  defaultHeaders?: Record<string, string>
  timeout?: number
  fetch?: ClientOptions['fetch']
  fetchOptions?: ClientOptions['fetchOptions']
}

type RequestOptions = {
  headers?: Record<string, string>
  signal?: AbortSignal
  timeout?: number
}

type OllamaChatMessage = {
  role: string
  content: string
  images?: string[]
  tool_calls?: Array<{
    function: {
      name: string
      arguments: Record<string, unknown>
    }
  }>
}

type OllamaChatChunk = {
  model?: string
  created_at?: string
  message?: OllamaChatMessage
  done?: boolean
  done_reason?: string
  total_duration?: number
  load_duration?: number
  prompt_eval_count?: number
  prompt_eval_duration?: number
  eval_count?: number
  eval_duration?: number
}

type OllamaChatResponse = {
  model: string
  created_at: string
  message: OllamaChatMessage
  done: boolean
  done_reason: string
  total_duration: number
  load_duration: number
  prompt_eval_count: number
  prompt_eval_duration: number
  eval_count: number
  eval_duration: number
}

type OllamaModel = {
  name: string
  modified_at: string
  size: number
  digest: string
  details?: {
    format?: string
    family?: string
    families?: string[]
    parameter_size?: string
    quantization_level?: string
  }
}

type OllamaListResponse = {
  models: OllamaModel[]
}

type ResponseEnvelope<T> = {
  data: T
  request_id: string | null
  response: Response
}

type PromiseWithResponse<T> = Promise<T> & {
  asResponse: () => Promise<Response>
  withResponse: () => Promise<ResponseEnvelope<T>>
}

type OpenBlock =
  | {
      kind: 'text'
      index: number
      closed: boolean
    }
  | {
      kind: 'tool_use'
      index: number
      sourceIndex: number
      id: string
      name: string
      closed: boolean
    }

const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434'

function joinUrl(baseUrl: string, path: string): string {
  const url = new URL(baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`)
  url.pathname = `${url.pathname.replace(/\/?$/, '/')}${path}`.replace(
    /\/+/g,
    '/',
  )
  return url.toString()
}

function toAnthropicUsage(usage: {
  input_tokens?: number
  output_tokens?: number
}): {
  input_tokens: number
  output_tokens: number
  cache_creation_input_tokens: number
  cache_read_input_tokens: number
} {
  return {
    input_tokens: usage.input_tokens ?? 0,
    output_tokens: usage.output_tokens ?? 0,
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: 0,
  }
}

function mapFinishReason(doneReason: string | null | undefined): null | string {
  switch (doneReason) {
    case 'tool_calls':
    case 'function_call':
      return 'tool_use'
    case 'length':
      return 'max_tokens'
    case 'content_filter':
      return 'refusal'
    case 'stop':
      return 'end_turn'
    default:
      return null
  }
}

function parseJsonObject(value: string | undefined): unknown {
  if (!value) return {}
  try {
    return JSON.parse(value)
  } catch {
    return {}
  }
}

function flattenToolResultContent(content: unknown): string {
  if (typeof content === 'string') {
    return content
  }
  if (!Array.isArray(content)) {
    return JSON.stringify(content ?? '')
  }
  return content
    .map(block => {
      if (typeof block === 'string') return block
      if (!block || typeof block !== 'object') return JSON.stringify(block)
      if ('text' in block && typeof block.text === 'string') return block.text
      if ('type' in block && block.type === 'image') {
        return '[image omitted]'
      }
      if ('type' in block && block.type === 'document') {
        return '[document omitted]'
      }
      return JSON.stringify(block)
    })
    .join('\n')
}

function flattenSystemPrompt(system: unknown): string | undefined {
  if (!Array.isArray(system)) {
    return typeof system === 'string' && system.length > 0 ? system : undefined
  }
  const text = system
    .map(block => {
      if (!block || typeof block !== 'object') return ''
      return 'text' in block && typeof block.text === 'string' ? block.text : ''
    })
    .filter(Boolean)
    .join('\n\n')
  return text.length > 0 ? text : undefined
}

function anthropicMessagesToOllama(
  system: unknown,
  messages: unknown,
): Array<OllamaChatMessage> {
  const out: Array<OllamaChatMessage> = []
  const systemPrompt = flattenSystemPrompt(system)
  if (systemPrompt) {
    out.push({ role: 'system', content: systemPrompt })
  }

  if (!Array.isArray(messages)) {
    return out
  }

  for (const rawMessage of messages) {
    if (!rawMessage || typeof rawMessage !== 'object') continue
    const message = rawMessage as Record<string, unknown>
    const role = message.role === 'assistant' ? 'assistant' : 'user'
    const content = message.content

    if (typeof content === 'string') {
      out.push({ role, content })
      continue
    }

    if (!Array.isArray(content)) {
      out.push({ role, content: JSON.stringify(content ?? '') })
      continue
    }

    if (role === 'assistant') {
      const textParts: string[] = []
      const toolCalls: Array<{
        function: { name: string; arguments: Record<string, unknown> }
      }> = []
      for (const block of content) {
        if (!block || typeof block !== 'object') continue
        const typedBlock = block as Record<string, unknown>
        if (typedBlock.type === 'text' && typeof typedBlock.text === 'string') {
          textParts.push(typedBlock.text)
          continue
        }
        if (typedBlock.type === 'tool_use') {
          toolCalls.push({
            function: {
              name: String(typedBlock.name ?? ''),
              arguments:
                typeof typedBlock.input === 'object' && typedBlock.input !== null
                  ? (typedBlock.input as Record<string, unknown>)
                  : (parseJsonObject(
                      typeof typedBlock.input === 'string'
                        ? typedBlock.input
                        : undefined,
                    ) as Record<string, unknown>),
            },
          })
        }
      }
      if (textParts.length > 0 || toolCalls.length > 0) {
        out.push({
          role: 'assistant',
          content: textParts.length > 0 ? textParts.join('\n') : '',
          tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
        })
      }
      continue
    }

    let pendingUserText: string[] = []
    const flushPendingUserText = () => {
      if (pendingUserText.length === 0) return
      out.push({ role: 'user', content: pendingUserText.join('\n') })
      pendingUserText = []
    }

    for (const block of content) {
      if (!block || typeof block !== 'object') continue
      const typedBlock = block as Record<string, unknown>
      switch (typedBlock.type) {
        case 'text':
          if (typeof typedBlock.text === 'string') {
            pendingUserText.push(typedBlock.text)
          }
          break
        case 'tool_result':
          flushPendingUserText()
          out.push({
            role: 'tool',
            content: flattenToolResultContent(typedBlock.content),
          })
          break
        case 'image': {
          const source =
            typedBlock.source && typeof typedBlock.source === 'object'
              ? (typedBlock.source as Record<string, unknown>)
              : null
          if (
            source?.type === 'base64' &&
            typeof source.data === 'string'
          ) {
            flushPendingUserText()
            const lastMsg = out[out.length - 1]
            if (lastMsg && lastMsg.role === 'user') {
              lastMsg.images = [...(lastMsg.images ?? []), source.data as string]
            } else {
              out.push({
                role: 'user',
                content: '',
                images: [source.data as string],
              })
            }
          } else {
            pendingUserText.push('[image omitted]')
          }
          break
        }
        case 'document':
          pendingUserText.push('[document omitted]')
          break
        default:
          pendingUserText.push(JSON.stringify(typedBlock))
          break
      }
    }
    flushPendingUserText()
  }

  return out
}

function anthropicToolsToOllama(tools: unknown): Array<Record<string, unknown>> | undefined {
  if (!Array.isArray(tools)) return undefined
  const mapped = tools
    .flatMap(tool => {
      if (!tool || typeof tool !== 'object') return []
      const typedTool = tool as Record<string, unknown>
      if (
        typeof typedTool.name !== 'string' ||
        typeof typedTool.description !== 'string' ||
        !typedTool.input_schema
      ) {
        return []
      }
      return [
        {
          type: 'function',
          function: {
            name: typedTool.name,
            description: typedTool.description,
            parameters: typedTool.input_schema,
          },
        },
      ]
    })
  return mapped.length > 0 ? mapped : undefined
}

function ollamaMessageToAnthropicContent(message: OllamaChatMessage): Array<Record<string, unknown>> {
  const content: Array<Record<string, unknown>> = []
  if (typeof message.content === 'string' && message.content.length > 0) {
    content.push({ type: 'text', text: message.content })
  }
  for (const toolCall of message.tool_calls ?? []) {
    content.push({
      type: 'tool_use',
      id: `toolu_${Math.random().toString(36).slice(2, 10)}`,
      name: toolCall.function?.name ?? '',
      input: toolCall.function?.arguments ?? {},
    })
  }
  if (content.length === 0) {
    content.push({ type: 'text', text: '' })
  }
  return content
}

function ollamaResponseToAnthropicMessage(
  response: OllamaChatResponse,
  model: string,
) {
  const hasToolCalls = (response.message.tool_calls?.length ?? 0) > 0
  const mappedStopReason = mapFinishReason(response.done_reason)
  const anthropicMessage = {
    id: `msg_${Math.random().toString(36).slice(2, 10)}`,
    type: 'message',
    role: 'assistant',
    model: response.model ?? model,
    content: ollamaMessageToAnthropicContent(response.message),
    stop_reason:
      hasToolCalls && (mappedStopReason === null || mappedStopReason === 'end_turn')
        ? 'tool_use'
        : mappedStopReason,
    stop_sequence: null,
    usage: toAnthropicUsage({
      input_tokens: response.prompt_eval_count,
      output_tokens: response.eval_count,
    }),
  }
  return anthropicMessage
}

async function* parseOllamaStream(response: Response) {
  const body = response.body
  if (!body) {
    throw new APIConnectionError({ message: 'Missing streaming response body.' })
  }
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    while (true) {
      const newlineIndex = buffer.indexOf('\n')
      if (newlineIndex === -1) break
      const rawLine = buffer.slice(0, newlineIndex)
      buffer = buffer.slice(newlineIndex + 1)
      const trimmed = rawLine.trim()
      if (!trimmed) continue
      try {
        yield JSON.parse(trimmed) as OllamaChatChunk
      } catch {
        continue
      }
    }
  }
  const trailing = buffer.trim()
  if (!trailing) return
  try {
    yield JSON.parse(trailing) as OllamaChatChunk
  } catch {
    // ignore
  }
}

function createOllamaEventStream(
  response: Response,
  model: string,
): AsyncIterable<unknown> & { controller: AbortController } {
  const controller = new AbortController()

  const iterable = (async function* () {
    const usage = toAnthropicUsage({})
    const openBlocks: OpenBlock[] = []
    let nextIndex = 0
    let emittedMessageStart = false
    let responseModel: string | undefined
    let finishReason: string | null | undefined = null
    let sawToolUse = false

    const ensureMessageStart = () => {
      if (emittedMessageStart) return
      emittedMessageStart = true
      return {
        type: 'message_start',
        message: {
          id: `msg_${Math.random().toString(36).slice(2, 10)}`,
          type: 'message',
          role: 'assistant',
          model: responseModel ?? model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage,
        },
      }
    }

    const getTextBlock = () => {
      const existing = openBlocks.find(block => block.kind === 'text')
      if (existing) return existing
      const created: OpenBlock = {
        kind: 'text',
        index: nextIndex++,
        closed: false,
      }
      openBlocks.push(created)
      return created
    }

    const getToolBlock = (toolIndex: number, id?: string, name?: string) => {
      const existing = openBlocks.find(
        block => block.kind === 'tool_use' && block.sourceIndex === toolIndex,
      )
      if (existing && existing.kind === 'tool_use') {
        if (name) existing.name = name
        if (id) existing.id = id
        return existing
      }
      const created: OpenBlock = {
        kind: 'tool_use',
        index: nextIndex++,
        sourceIndex: toolIndex,
        id: id ?? `toolu_${Math.random().toString(36).slice(2, 10)}`,
        name: name ?? '',
        closed: false,
      }
      openBlocks.push(created)
      return created
    }

    const closeOpenBlocks = function* () {
      for (const block of [...openBlocks].sort((a, b) => a.index - b.index)) {
        if (block.closed) continue
        block.closed = true
        yield {
          type: 'content_block_stop',
          index: block.index,
        }
      }
    }

    for await (const chunk of parseOllamaStream(response)) {
      if (!responseModel && chunk.model) {
        responseModel = chunk.model
      }
      if (chunk.prompt_eval_count !== undefined) {
        usage.input_tokens = chunk.prompt_eval_count
      }
      if (chunk.eval_count !== undefined) {
        usage.output_tokens = chunk.eval_count
      }

      const startEvent = ensureMessageStart()
      if (startEvent) {
        yield startEvent
      }

      const msg = chunk.message
      if (!msg) {
        if (chunk.done) {
          finishReason = chunk.done_reason ?? 'stop'
          yield* closeOpenBlocks()
        }
        continue
      }

      if (typeof msg.content === 'string' && msg.content.length > 0) {
        const block = getTextBlock()
        if (!block.closed && !('started' in (block as Record<string, unknown>))) {
          ;(block as Record<string, unknown>).started = true
          yield {
            type: 'content_block_start',
            index: block.index,
            content_block: {
              type: 'text',
              text: '',
            },
          }
        }
        yield {
          type: 'content_block_delta',
          index: block.index,
          delta: {
            type: 'text_delta',
            text: msg.content,
          },
        }
      }

      for (let i = 0; i < (msg.tool_calls?.length ?? 0); i++) {
        const toolCall = msg.tool_calls![i]!
        sawToolUse = true
        const block = getToolBlock(i, undefined, toolCall.function?.name)
        if (
          !block.closed &&
          !('started' in (block as Record<string, unknown>)) &&
          block.name.length > 0
        ) {
          ;(block as Record<string, unknown>).started = true
          yield {
            type: 'content_block_start',
            index: block.index,
            content_block: {
              type: 'tool_use',
              id: block.id,
              name: block.name,
              input: '',
            },
          }
        }
        if (toolCall.function?.arguments) {
          const argsStr = JSON.stringify(toolCall.function.arguments)
          if (!('started' in (block as Record<string, unknown>))) {
            ;(block as Record<string, unknown>).started = true
            yield {
              type: 'content_block_start',
              index: block.index,
              content_block: {
                type: 'tool_use',
                id: block.id,
                name: block.name,
                input: '',
              },
            }
          }
          yield {
            type: 'content_block_delta',
            index: block.index,
            delta: {
              type: 'input_json_delta',
              partial_json: argsStr,
            },
          }
        }
      }

      if (chunk.done) {
        finishReason = chunk.done_reason ?? 'stop'
        yield* closeOpenBlocks()
      }
    }

    if (!emittedMessageStart) {
      yield {
        type: 'message_start',
        message: {
          id: `msg_${Math.random().toString(36).slice(2, 10)}`,
          type: 'message',
          role: 'assistant',
          model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage,
        },
      }
    }

    yield* closeOpenBlocks()
    const mappedStopReason = mapFinishReason(finishReason)
    yield {
      type: 'message_delta',
      delta: {
        stop_reason:
          sawToolUse && (mappedStopReason === null || mappedStopReason === 'end_turn')
            ? 'tool_use'
            : mappedStopReason,
      },
      usage,
    }
    yield { type: 'message_stop' }
  })()

  return Object.assign(iterable, { controller })
}

async function requestJson(
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
): Promise<Response> {
  try {
    return await fetchFn(url, init)
  } catch (error) {
    if (init.signal?.aborted) {
      throw new APIUserAbortError()
    }
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new APIConnectionTimeoutError({ message: error.message })
    }
    throw new APIConnectionError({
      message: error instanceof Error ? error.message : 'Connection error.',
      cause: error instanceof Error ? error : undefined,
    })
  }
}

function buildHeaders(
  defaultHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>,
): Headers {
  const headers = new Headers({
    ...defaultHeaders,
    'content-type': 'application/json',
    ...(extraHeaders ?? {}),
  })
  return headers
}

function buildSignal(
  signal: AbortSignal | undefined,
  timeout: number | undefined,
): AbortSignal | undefined {
  if (!signal && !timeout) return undefined
  if (signal && timeout && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([signal, AbortSignal.timeout(timeout)])
  }
  if (!signal && timeout) {
    return AbortSignal.timeout(timeout)
  }
  return signal
}

function createPromiseWithResponse<T>(
  promise: Promise<ResponseEnvelope<T>>,
): PromiseWithResponse<T> {
  const typed = promise.then(result => result.data) as PromiseWithResponse<T>
  typed.asResponse = async () => (await promise).response
  typed.withResponse = async () => promise
  return typed
}

export async function listOllamaModels(
  baseURL: string = DEFAULT_OLLAMA_BASE_URL,
): Promise<OllamaModel[]> {
  try {
    const url = joinUrl(baseURL, 'api/tags')
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'content-type': 'application/json' },
    })
    if (!response.ok) {
      return []
    }
    const data = (await response.json()) as OllamaListResponse
    return data.models ?? []
  } catch {
    return []
  }
}

export async function checkOllamaAvailable(
  baseURL: string = DEFAULT_OLLAMA_BASE_URL,
): Promise<boolean> {
  try {
    const url = joinUrl(baseURL, 'api/tags')
    const response = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(3000),
    })
    return response.ok
  } catch {
    return false
  }
}

export function createOllamaClient(
  options: OllamaClientOptions = {},
) {
  const baseURL = options.baseURL ?? DEFAULT_OLLAMA_BASE_URL
  const fetchFn = (options.fetch ?? globalThis.fetch).bind(globalThis)
  const defaultHeaders = options.defaultHeaders ?? {}

  const create = (
    params: Record<string, unknown>,
    requestOptions: RequestOptions = {},
  ) => {
    const promise = (async (): Promise<ResponseEnvelope<unknown>> => {
      const url = joinUrl(baseURL, 'api/chat')
      const body = {
        model: params.model,
        messages: anthropicMessagesToOllama(params.system, params.messages),
        tools: anthropicToolsToOllama(params.tools),
        stream: params.stream === true,
        ...(typeof params.max_tokens === 'number'
          ? { options: { num_predict: params.max_tokens } }
          : {}),
        ...(typeof params.temperature === 'number'
          ? { options: { temperature: params.temperature } }
          : {}),
        ...(Array.isArray(params.stop_sequences)
          ? { options: { stop: params.stop_sequences } }
          : {}),
        format: params.format,
      }

      const response = await requestJson(fetchFn, url, {
        method: 'POST',
        headers: buildHeaders(
          defaultHeaders,
          requestOptions.headers,
        ),
        body: JSON.stringify(body),
        signal: buildSignal(requestOptions.signal, requestOptions.timeout ?? options.timeout),
        ...(options.fetchOptions as RequestInit | undefined),
      })

      if (!response.ok) {
        const rawBody = await response.text()
        throw APIError.generate(
          response.status,
          parseJsonObject(rawBody) as Record<string, unknown> | undefined,
          undefined,
          response.headers,
        )
      }

      if (params.stream === true) {
        return {
          data: createOllamaEventStream(response, String(params.model ?? '')),
          request_id: null,
          response,
        }
      }

      const json = (await response.json()) as OllamaChatResponse
      return {
        data: ollamaResponseToAnthropicMessage(
          json,
          String(params.model ?? ''),
        ),
        request_id: null,
        response,
      }
    })()

    return createPromiseWithResponse(promise)
  }

  return {
    beta: {
      messages: {
        create,
      },
    },
    models: {
      async *list() {
        const models = await listOllamaModels(baseURL)
        for (const model of models) {
          yield {
            id: model.name,
            name: model.name,
          }
        }
        return
      },
    },
  }
}
