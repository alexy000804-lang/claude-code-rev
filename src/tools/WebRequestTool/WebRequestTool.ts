import axios from 'axios'
import { z } from 'zod/v4'
import { buildTool, type ToolDef } from '../../Tool.js'
import type { PermissionResult } from '../../utils/permissions/PermissionResult.js'
import { getRuleByContentsForTool } from '../../utils/permissions/permissions.js'
import type { PermissionUpdate } from '../../types/permissions.js'
import { formatFileSize } from '../../utils/format.js'
import { lazySchema } from '../../utils/lazySchema.js'
import { getWebFetchUserAgent } from '../../utils/http.js'
import { isPreapprovedHost } from '../WebFetchTool/preapproved.js'
import { DESCRIPTION, WEB_REQUEST_TOOL_NAME } from './prompt.js'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD'] as const

const inputSchema = lazySchema(() =>
  z.strictObject({
    url: z.string().url().describe('The URL to make the request to'),
    method: z
      .enum(HTTP_METHODS)
      .default('GET')
      .describe('The HTTP method to use'),
    headers: z
      .record(z.string(), z.string())
      .optional()
      .describe('HTTP headers to include in the request'),
    body: z
      .string()
      .optional()
      .describe('The request body (for POST/PUT/PATCH)'),
  }),
)
type InputSchema = ReturnType<typeof inputSchema>

const outputSchema = lazySchema(() =>
  z.object({
    status: z.number().describe('HTTP response status code'),
    statusText: z.string().describe('HTTP response status text'),
    headers: z.record(z.string(), z.string()).describe('Response headers'),
    body: z.string().describe('Response body content'),
    bytes: z.number().describe('Size of the response body in bytes'),
    url: z.string().describe('The URL that was requested'),
    durationMs: z.number().describe('Time taken to complete the request'),
  }),
)
type OutputSchema = ReturnType<typeof outputSchema>

export type Output = z.infer<OutputSchema>

function webRequestToolInputToPermissionRuleContent(input: {
  [k: string]: unknown
}): string {
  try {
    const parsedInput = WebRequestTool.inputSchema.safeParse(input)
    if (!parsedInput.success) {
      return `input:${input.toString()}`
    }
    const { url } = parsedInput.data
    const hostname = new URL(url).hostname
    return `domain:${hostname}`
  } catch {
    return `input:${input.toString()}`
  }
}

const MAX_RESPONSE_SIZE = 1 * 1024 * 1024
const REQUEST_TIMEOUT = 60_000

export const WebRequestTool = buildTool({
  name: WEB_REQUEST_TOOL_NAME,
  searchHint: 'make HTTP requests to APIs and websites',
  maxResultSizeChars: 100_000,
  shouldDefer: true,
  async description(input) {
    const { url, method } = input as { url: string; method: string }
    try {
      const hostname = new URL(url).hostname
      return `Claude wants to send a ${method} request to ${hostname}`
    } catch {
      return `Claude wants to send a ${method} request`
    }
  },
  userFacingName() {
    return 'Web Request'
  },
  get inputSchema(): InputSchema {
    return inputSchema()
  },
  get outputSchema(): OutputSchema {
    return outputSchema()
  },
  isConcurrencySafe() {
    return true
  },
  isReadOnly() {
    const method = this.inputSchema.shape.method.default
    return ['GET', 'HEAD'].includes(method)
  },
  toAutoClassifierInput(input) {
    return `${input.method}: ${input.url}`
  },
  async checkPermissions(input, context): Promise<PermissionResult> {
    const appState = context.getAppState()
    const permissionContext = appState.toolPermissionContext

    try {
      const { url } = input as { url: string }
      const parsedUrl = new URL(url)
      if (isPreapprovedHost(parsedUrl.hostname, parsedUrl.pathname)) {
        return {
          behavior: 'allow',
          updatedInput: input,
          decisionReason: { type: 'other', reason: 'Preapproved host' },
        }
      }
    } catch {
    }

    const ruleContent = webRequestToolInputToPermissionRuleContent(input)

    const denyRule = getRuleByContentsForTool(
      permissionContext,
      WebRequestTool,
      'deny',
    ).get(ruleContent)
    if (denyRule) {
      return {
        behavior: 'deny',
        message: `${WebRequestTool.name} denied access to ${ruleContent}.`,
        decisionReason: {
          type: 'rule',
          rule: denyRule,
        },
      }
    }

    const askRule = getRuleByContentsForTool(
      permissionContext,
      WebRequestTool,
      'ask',
    ).get(ruleContent)
    if (askRule) {
      return {
        behavior: 'ask',
        message: `Claude requested permissions to use ${WebRequestTool.name}, but you haven't granted it yet.`,
        decisionReason: {
          type: 'rule',
          rule: askRule,
        },
        suggestions: buildSuggestions(ruleContent),
      }
    }

    const allowRule = getRuleByContentsForTool(
      permissionContext,
      WebRequestTool,
      'allow',
    ).get(ruleContent)
    if (allowRule) {
      return {
        behavior: 'allow',
        updatedInput: input,
        decisionReason: {
          type: 'rule',
          rule: allowRule,
        },
      }
    }

    return {
      behavior: 'ask',
      message: `Claude requested permissions to use ${WebRequestTool.name}, but you haven't granted it yet.`,
      suggestions: buildSuggestions(ruleContent),
    }
  },
  async prompt() {
    return DESCRIPTION
  },
  async validateInput(input) {
    const { url, method } = input
    try {
      new URL(url)
    } catch {
      return {
        result: false,
        message: `Error: Invalid URL "${url}". The URL provided could not be parsed.`,
        meta: { reason: 'invalid_url' },
        errorCode: 1,
      }
    }

    if (!HTTP_METHODS.includes(method as (typeof HTTP_METHODS)[number])) {
      return {
        result: false,
        message: `Error: Invalid HTTP method "${method}". Must be one of: ${HTTP_METHODS.join(', ')}`,
        meta: { reason: 'invalid_method' },
        errorCode: 2,
      }
    }

    if (['POST', 'PUT', 'PATCH'].includes(method) && !input.body) {
      return {
        result: false,
        message: `Error: ${method} requests require a body`,
        meta: { reason: 'missing_body' },
        errorCode: 3,
      }
    }

    return { result: true }
  },
  async call(
    { url, method, headers, body },
    { abortController },
  ) {
    const start = Date.now()

    let upgradedUrl = url
    try {
      const parsedUrl = new URL(url)
      if (parsedUrl.protocol === 'http:') {
        parsedUrl.protocol = 'https:'
        upgradedUrl = parsedUrl.toString()
      }
    } catch {
    }

    const defaultHeaders = {
      'User-Agent': getWebFetchUserAgent(),
      Accept: 'application/json, text/plain, */*',
    }

    const response = await axios({
      url: upgradedUrl,
      method,
      headers: { ...defaultHeaders, ...headers },
      data: body,
      timeout: REQUEST_TIMEOUT,
      maxContentLength: MAX_RESPONSE_SIZE,
      signal: abortController.signal,
      validateStatus: () => true,
    })

    const responseBody = response.data instanceof Buffer
      ? response.data.toString('utf-8')
      : typeof response.data === 'object'
        ? JSON.stringify(response.data, null, 2)
        : String(response.data)

    const bytes = Buffer.byteLength(responseBody)

    const output: Output = {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers as Record<string, string>,
      body: responseBody,
      bytes,
      url: upgradedUrl,
      durationMs: Date.now() - start,
    }

    return {
      data: output,
    }
  },
  mapToolResultToToolResultBlockParam({ status, statusText, body, bytes }, toolUseID) {
    const truncatedBody = body.length > 2000 ? body.slice(0, 2000) + '...' : body
    return {
      tool_use_id: toolUseID,
      type: 'tool_result',
      content: `HTTP ${status} ${statusText} (${formatFileSize(bytes)})\n\n${truncatedBody}`,
    }
  },
} satisfies ToolDef<InputSchema, Output>)

function buildSuggestions(ruleContent: string): PermissionUpdate[] {
  return [
    {
      type: 'addRules',
      destination: 'localSettings',
      rules: [{ toolName: WEB_REQUEST_TOOL_NAME, ruleContent }],
      behavior: 'allow',
    },
  ]
}