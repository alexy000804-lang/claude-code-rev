import { z } from 'zod/v4'
import { buildTool, type ToolDef } from '../../Tool.js'
import type { PermissionResult } from '../../utils/permissions/PermissionResult.js'
import { getRuleByContentsForTool } from '../../utils/permissions/permissions.js'
import type { PermissionUpdate } from '../../types/permissions.js'
import { formatFileSize } from '../../utils/format.js'
import { lazySchema } from '../../utils/lazySchema.js'
import {
  getURLMarkdownContent,
  isPreapprovedUrl,
  type FetchedContent,
} from '../WebFetchTool/utils.js'
import { isPreapprovedHost } from '../WebFetchTool/preapproved.js'
import { DESCRIPTION, WEB_DOWNLOAD_TOOL_NAME } from './prompt.js'

const inputSchema = lazySchema(() =>
  z.strictObject({
    url: z.string().url().describe('The URL of the file to download'),
    output_path: z
      .string()
      .optional()
      .describe(
        'Optional local file path to save the downloaded file. If not specified, the file will be saved to the current working directory with the filename from the URL',
      ),
  }),
)
type InputSchema = ReturnType<typeof inputSchema>

const outputSchema = lazySchema(() =>
  z.object({
    bytes: z.number().describe('Size of the downloaded file in bytes'),
    code: z.number().describe('HTTP response code'),
    codeText: z.string().describe('HTTP response code text'),
    local_path: z.string().describe('The local file path where the file was saved'),
    url: z.string().describe('The URL that was downloaded'),
    durationMs: z.number().describe('Time taken to download the file'),
  }),
)
type OutputSchema = ReturnType<typeof outputSchema>

export type Output = z.infer<OutputSchema>

function webDownloadToolInputToPermissionRuleContent(input: {
  [k: string]: unknown
}): string {
  try {
    const parsedInput = WebDownloadTool.inputSchema.safeParse(input)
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

export const WebDownloadTool = buildTool({
  name: WEB_DOWNLOAD_TOOL_NAME,
  searchHint: 'download files from URLs to local filesystem',
  maxResultSizeChars: 100_000,
  shouldDefer: true,
  async description(input) {
    const { url } = input as { url: string }
    try {
      const hostname = new URL(url).hostname
      return `Claude wants to download a file from ${hostname}`
    } catch {
      return `Claude wants to download a file from this URL`
    }
  },
  userFacingName() {
    return 'Download'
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
    return false
  },
  toAutoClassifierInput(input) {
    return input.url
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

    const ruleContent = webDownloadToolInputToPermissionRuleContent(input)

    const denyRule = getRuleByContentsForTool(
      permissionContext,
      WebDownloadTool,
      'deny',
    ).get(ruleContent)
    if (denyRule) {
      return {
        behavior: 'deny',
        message: `${WebDownloadTool.name} denied access to ${ruleContent}.`,
        decisionReason: {
          type: 'rule',
          rule: denyRule,
        },
      }
    }

    const askRule = getRuleByContentsForTool(
      permissionContext,
      WebDownloadTool,
      'ask',
    ).get(ruleContent)
    if (askRule) {
      return {
        behavior: 'ask',
        message: `Claude requested permissions to use ${WebDownloadTool.name}, but you haven't granted it yet.`,
        decisionReason: {
          type: 'rule',
          rule: askRule,
        },
        suggestions: buildSuggestions(ruleContent),
      }
    }

    const allowRule = getRuleByContentsForTool(
      permissionContext,
      WebDownloadTool,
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
      message: `Claude requested permissions to use ${WebDownloadTool.name}, but you haven't granted it yet.`,
      suggestions: buildSuggestions(ruleContent),
    }
  },
  async prompt() {
    return DESCRIPTION
  },
  async validateInput(input) {
    const { url } = input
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
    return { result: true }
  },
  async call(
    { url, output_path },
    { abortController },
  ) {
    const start = Date.now()

    const response = await getURLMarkdownContent(url, abortController)

    if ('type' in response && response.type === 'redirect') {
      const statusText =
        response.statusCode === 301
          ? 'Moved Permanently'
          : response.statusCode === 308
            ? 'Permanent Redirect'
            : response.statusCode === 307
              ? 'Temporary Redirect'
              : 'Found'

      throw new Error(
        `REDIRECT DETECTED: The URL redirects to a different host.

Original URL: ${response.originalUrl}
Redirect URL: ${response.redirectUrl}
Status: ${response.statusCode} ${statusText}

To complete your request, please use WebDownload again with these parameters:
- url: "${response.redirectUrl}"`,
      )
    }

    const { bytes, code, codeText, contentType, persistedPath } = response as FetchedContent

    if (!persistedPath) {
      throw new Error(`Failed to persist downloaded content from ${url}`)
    }

    const output: Output = {
      bytes,
      code,
      codeText,
      local_path: persistedPath,
      url,
      durationMs: Date.now() - start,
    }

    return {
      data: output,
    }
  },
  mapToolResultToToolResultBlockParam({ local_path, bytes, code, codeText }, toolUseID) {
    return {
      tool_use_id: toolUseID,
      type: 'tool_result',
      content: `Successfully downloaded file to ${local_path} (${formatFileSize(bytes)}, ${code} ${codeText})`,
    }
  },
} satisfies ToolDef<InputSchema, Output>)

function buildSuggestions(ruleContent: string): PermissionUpdate[] {
  return [
    {
      type: 'addRules',
      destination: 'localSettings',
      rules: [{ toolName: WEB_DOWNLOAD_TOOL_NAME, ruleContent }],
      behavior: 'allow',
    },
  ]
}