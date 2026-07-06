import { describe, it, expect } from 'bun:test'
import { getAndroidInfo, isAndroid, isTermux, getAndroidTools } from '../src/utils/android/androidDetector.js'
import { getAndroidHomeDir, getAndroidClaudeDir, getAndroidProjectsDir, normalizeAndroidPath, getAndroidTerminalSize, getAndroidNetworkInfo, optimizeAndroidPerformance } from '../src/utils/android/androidUtils.js'

describe('Android Environment Detection', () => {
  it('should export isAndroid function', () => {
    expect(typeof isAndroid).toBe('function')
  })

  it('should export isTermux function', () => {
    expect(typeof isTermux).toBe('function')
  })

  it('should export getAndroidInfo function', () => {
    expect(typeof getAndroidInfo).toBe('function')
  })

  it('should export getAndroidTools function', () => {
    expect(typeof getAndroidTools).toBe('function')
  })

  it('should return valid AndroidInfo object', () => {
    const info = getAndroidInfo()
    expect(info).toBeDefined()
    expect(typeof info.isAndroid).toBe('boolean')
    expect(typeof info.isTermux).toBe('boolean')
    expect(typeof info.cpuArchitecture).toBe('string')
    expect(Array.isArray(info.availableTools)).toBe(true)
  })

  it('should return array of available tools', () => {
    const tools = getAndroidTools()
    expect(Array.isArray(tools)).toBe(true)
  })
})

describe('Android Utils', () => {
  it('should export getAndroidHomeDir function', () => {
    expect(typeof getAndroidHomeDir).toBe('function')
  })

  it('should export getAndroidClaudeDir function', () => {
    expect(typeof getAndroidClaudeDir).toBe('function')
  })

  it('should export getAndroidProjectsDir function', () => {
    expect(typeof getAndroidProjectsDir).toBe('function')
  })

  it('should export normalizeAndroidPath function', () => {
    expect(typeof normalizeAndroidPath).toBe('function')
  })

  it('should export getAndroidTerminalSize function', () => {
    expect(typeof getAndroidTerminalSize).toBe('function')
  })

  it('should export getAndroidNetworkInfo function', () => {
    expect(typeof getAndroidNetworkInfo).toBe('function')
  })

  it('should export optimizeAndroidPerformance function', () => {
    expect(typeof optimizeAndroidPerformance).toBe('function')
  })

  it('should return valid directory paths', () => {
    const homeDir = getAndroidHomeDir()
    expect(typeof homeDir).toBe('string')
    expect(homeDir.length > 0).toBe(true)

    const claudeDir = getAndroidClaudeDir()
    expect(typeof claudeDir).toBe('string')
    expect(claudeDir.length > 0).toBe(true)

    const projectsDir = getAndroidProjectsDir()
    expect(typeof projectsDir).toBe('string')
    expect(projectsDir.length > 0).toBe(true)
  })

  it('should normalize Android paths correctly', () => {
    const testPath = '/sdcard/Download/test.txt'
    const normalized = normalizeAndroidPath(testPath)
    expect(typeof normalized).toBe('string')
    expect(normalized.length > 0).toBe(true)
  })

  it('should return valid terminal size', () => {
    const size = getAndroidTerminalSize()
    expect(size).toBeDefined()
    expect(typeof size.columns).toBe('number')
    expect(typeof size.rows).toBe('number')
    expect(size.columns > 0).toBe(true)
    expect(size.rows > 0).toBe(true)
  })

  it('should return network info', () => {
    const networkInfo = getAndroidNetworkInfo()
    expect(networkInfo).toBeDefined()
    expect(typeof networkInfo.isConnected).toBe('boolean')
    expect(typeof networkInfo.networkType).toBe('string')
  })

  it('should optimize performance without errors', () => {
    expect(() => optimizeAndroidPerformance()).not.toThrow()
  })
})