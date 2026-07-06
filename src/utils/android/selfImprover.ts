import { join } from 'path'
import { getAndroidClaudeDir } from './androidUtils.js'
import { isAndroid } from './androidDetector.js'
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { jsonStringify } from '../slowOperations.js'
import { logError } from '../log.js'
import { randomUUID } from 'crypto'

export type ImprovementRecord = {
  id: string
  timestamp: number
  type: 'code_quality' | 'performance' | 'memory_usage' | 'user_preference' | 'tool_effectiveness' | 'environment_adaptation'
  details: Record<string, unknown>
  score: number
  applied: boolean
}

export type LearningModel = {
  userPreferences: {
    preferredLanguages: string[]
    preferredTools: string[]
    codeStyle: 'verbose' | 'concise' | 'balanced'
    indentation: 'spaces' | 'tabs'
    indentSize: number
    maxLinesPerFile: number
  }
  environmentOptimizations: {
    memoryThreshold: number
    batteryThreshold: number
    networkQuality: 'excellent' | 'good' | 'poor'
    preferredModels: string[]
  }
  toolEffectiveness: Record<string, {
    successRate: number
    usageCount: number
    averageTime: number
    lastUsed: number
  }>
  improvementHistory: ImprovementRecord[]
}

const DEFAULT_LEARNING_MODEL: LearningModel = {
  userPreferences: {
    preferredLanguages: ['javascript', 'typescript', 'python'],
    preferredTools: ['bash', 'read', 'write', 'edit'],
    codeStyle: 'balanced',
    indentation: 'spaces',
    indentSize: 2,
    maxLinesPerFile: 200,
  },
  environmentOptimizations: {
    memoryThreshold: 80,
    batteryThreshold: 20,
    networkQuality: 'good',
    preferredModels: ['claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
  },
  toolEffectiveness: {},
  improvementHistory: [],
}

export class SelfImprover {
  private model: LearningModel
  private modelPath: string
  private lastSaveTime: number = 0
  private saveInterval: number = 60000

  constructor() {
    this.modelPath = join(getAndroidClaudeDir(), 'learning-model.json')
    this.model = this.loadModel()
  }

  private loadModel(): LearningModel {
    try {
      if (existsSync(this.modelPath)) {
        const content = readFileSync(this.modelPath, { encoding: 'utf8' })
        const parsed = JSON.parse(content)
        return { ...DEFAULT_LEARNING_MODEL, ...parsed }
      }
    } catch (error) {
      logError(error)
    }
    return { ...DEFAULT_LEARNING_MODEL }
  }

  private saveModel(): void {
    const now = Date.now()
    if (now - this.lastSaveTime < this.saveInterval) {
      return
    }
    this.lastSaveTime = now

    try {
      const dir = join(getAndroidClaudeDir())
      if (!existsSync(dir)) {
        require('fs').mkdirSync(dir, { recursive: true })
      }
      writeFileSync(this.modelPath, jsonStringify(this.model), 'utf8')
    } catch (error) {
      logError(error)
    }
  }

  recordToolUsage(toolName: string, success: boolean, durationMs: number): void {
    if (!this.model.toolEffectiveness[toolName]) {
      this.model.toolEffectiveness[toolName] = {
        successRate: 0,
        usageCount: 0,
        averageTime: 0,
        lastUsed: Date.now(),
      }
    }

    const record = this.model.toolEffectiveness[toolName]
    record.usageCount++
    record.lastUsed = Date.now()
    record.successRate = ((record.successRate * (record.usageCount - 1)) + (success ? 1 : 0)) / record.usageCount
    record.averageTime = ((record.averageTime * (record.usageCount - 1)) + durationMs) / record.usageCount

    this.saveModel()
  }

  getEffectiveTools(limit: number = 5): string[] {
    const tools = Object.entries(this.model.toolEffectiveness)
      .filter(([, stats]) => stats.usageCount > 0)
      .sort((a, b) => b[1].successRate - a[1].successRate)
      .map(([name]) => name)

    return tools.slice(0, limit)
  }

  updateUserPreferences(updates: Partial<LearningModel['userPreferences']>): void {
    this.model.userPreferences = { ...this.model.userPreferences, ...updates }
    this.saveModel()
  }

  updateEnvironmentOptimizations(updates: Partial<LearningModel['environmentOptimizations']>): void {
    this.model.environmentOptimizations = { ...this.model.environmentOptimizations, ...updates }
    this.saveModel()
  }

  recordImprovement(type: ImprovementRecord['type'], details: Record<string, unknown>, score: number): void {
    const record: ImprovementRecord = {
      id: randomUUID(),
      timestamp: Date.now(),
      type,
      details,
      score,
      applied: false,
    }

    this.model.improvementHistory.unshift(record)
    if (this.model.improvementHistory.length > 100) {
      this.model.improvementHistory = this.model.improvementHistory.slice(0, 100)
    }

    this.saveModel()
  }

  applyImprovement(improvementId: string): void {
    const record = this.model.improvementHistory.find(r => r.id === improvementId)
    if (record) {
      record.applied = true
      this.saveModel()
    }
  }

  getPendingImprovements(): ImprovementRecord[] {
    return this.model.improvementHistory.filter(r => !r.applied)
  }

  getModel(): LearningModel {
    return { ...this.model }
  }

  analyzeCodeQuality(code: string, language: string): { score: number; suggestions: string[] } {
    const suggestions: string[] = []
    let score = 80

    if (code.length > this.model.userPreferences.maxLinesPerFile) {
      suggestions.push(`Consider splitting this file into smaller modules (currently ${code.length} chars)`)
      score -= 10
    }

    const lines = code.split('\n')
    const longLines = lines.filter(line => line.length > 120).length
    if (longLines > lines.length * 0.2) {
      suggestions.push('Some lines exceed recommended length of 120 characters')
      score -= 5
    }

    const emptyLines = lines.filter(line => line.trim() === '').length
    if (emptyLines > lines.length * 0.3) {
      suggestions.push('Consider reducing excessive empty lines')
      score -= 5
    }

    if (!code.includes('function') && !code.includes('const') && !code.includes('let')) {
      suggestions.push('Consider adding proper function declarations')
      score -= 10
    }

    return { score: Math.max(0, Math.min(100, score)), suggestions }
  }

  optimizeForAndroid(code: string): string {
    if (!isAndroid()) {
      return code
    }

    let optimized = code

    optimized = optimized.replace(/console\.log\(/g, '// console.log(')
    
    const memoryIntensivePatterns = [
      /new\s+Array\(\d{5,}\)/g,
      /\.map\(\)\.filter\(\)\.reduce\(\)/g,
    ]
    for (const pattern of memoryIntensivePatterns) {
      if (pattern.test(optimized)) {
        optimized = optimized.replace(/(\/\/.*)?$/m, '\n// NOTE: Consider optimizing memory usage for Android')
        break
      }
    }

    return optimized
  }

  suggestModel(): string {
    const memoryInfo = require('./androidUtils.js').getAndroidMemoryInfo()
    const batteryLevel = require('./androidUtils.js').getAndroidBatteryLevel()

    if (memoryInfo && memoryInfo.usedPercent > 85) {
      return this.model.environmentOptimizations.preferredModels[1] || 'claude-3-haiku-20240307'
    }

    if (batteryLevel !== null && batteryLevel < 30) {
      return this.model.environmentOptimizations.preferredModels[1] || 'claude-3-haiku-20240307'
    }

    return this.model.environmentOptimizations.preferredModels[0] || 'claude-3-sonnet-20240229'
  }

  getCodeStyle(): 'verbose' | 'concise' | 'balanced' {
    return this.model.userPreferences.codeStyle
  }

  getIndentationConfig(): { type: 'spaces' | 'tabs'; size: number } {
    return {
      type: this.model.userPreferences.indentation,
      size: this.model.userPreferences.indentSize,
    }
  }

  getPreferredLanguages(): string[] {
    return this.model.userPreferences.preferredLanguages
  }

  getPerformanceRecommendations(): string[] {
    const recommendations: string[] = []
    const memoryInfo = require('./androidUtils.js').getAndroidMemoryInfo()
    const batteryLevel = require('./androidUtils.js').getAndroidBatteryLevel()
    const networkInfo = require('./androidUtils.js').getAndroidNetworkInfo()

    if (memoryInfo && memoryInfo.usedPercent > this.model.environmentOptimizations.memoryThreshold) {
      recommendations.push('Memory usage is high, consider using simpler models')
    }

    if (batteryLevel !== null && batteryLevel < this.model.environmentOptimizations.batteryThreshold) {
      recommendations.push('Battery is low, consider reducing API calls')
    }

    if (!networkInfo.isConnected) {
      recommendations.push('No network connection, working offline')
    }

    return recommendations
  }

  resetModel(): void {
    this.model = { ...DEFAULT_LEARNING_MODEL }
    this.saveModel()
  }
}

export const selfImprover = new SelfImprover()