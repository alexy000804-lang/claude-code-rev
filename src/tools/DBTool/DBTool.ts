import {
  setKeyValue,
  getKeyValue,
  deleteKeyValue,
  listKeys,
  saveSkill,
  getSkill,
  listSkills,
  deleteSkill,
  executeSQL,
} from '../../services/localDatabase/localDatabase.js'

const toolSchema = {
  type: 'object',
  properties: {
    operation: {
      type: 'string',
      enum: ['set', 'get', 'delete', 'list', 'save_skill', 'get_skill', 'list_skills', 'delete_skill', 'query'],
      description: 'The database operation to perform',
    },
    key: {
      type: 'string',
      description: 'The key for KV operations',
    },
    value: {
      type: 'string',
      description: 'The value for set operation',
    },
    skill: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        content: { type: 'string' },
        allowed_tools: { type: 'array', items: { type: 'string' } },
        when_to_use: { type: 'string' },
        argument_hint: { type: 'string' },
        arguments: { type: 'array', items: { type: 'string' } },
        context: { type: 'string' },
        version: { type: 'string' },
      },
      required: ['name', 'content'],
    },
    skill_name: {
      type: 'string',
      description: 'The name of the skill for get/delete operations',
    },
    sql: {
      type: 'string',
      description: 'SQL query to execute',
    },
    params: {
      type: 'array',
      items: { type: 'string' },
      description: 'Parameters for SQL query',
    },
  },
  required: ['operation'],
}

function validateInput(input: unknown): { valid: boolean; error?: string } {
  if (typeof input !== 'object' || input === null) {
    return { valid: false, error: 'Input must be an object' }
  }
  
  const { operation } = input as { operation?: string }
  
  if (!operation) {
    return { valid: false, error: 'operation is required' }
  }
  
  const validOperations = ['set', 'get', 'delete', 'list', 'save_skill', 'get_skill', 'list_skills', 'delete_skill', 'query']
  if (!validOperations.includes(operation)) {
    return { valid: false, error: `Invalid operation: ${operation}` }
  }
  
  if (['set', 'get', 'delete'].includes(operation) && !('key' in input)) {
    return { valid: false, error: 'key is required for this operation' }
  }
  
  if (operation === 'set' && !('value' in input)) {
    return { valid: false, error: 'value is required for set operation' }
  }
  
  if (operation === 'save_skill' && !('skill' in input)) {
    return { valid: false, error: 'skill is required for save_skill operation' }
  }
  
  if (['get_skill', 'delete_skill'].includes(operation) && !('skill_name' in input)) {
    return { valid: false, error: 'skill_name is required for this operation' }
  }
  
  if (operation === 'query' && !('sql' in input)) {
    return { valid: false, error: 'sql is required for query operation' }
  }
  
  return { valid: true }
}

async function call(input: unknown): Promise<{ content: string }> {
  const validation = validateInput(input)
  if (!validation.valid) {
    return { content: `Error: ${validation.error}` }
  }
  
  const { operation, key, value, skill, skill_name, sql, params } = input as {
    operation: string
    key?: string
    value?: string
    skill?: {
      name: string
      description?: string
      content: string
      allowed_tools?: string[]
      when_to_use?: string
      argument_hint?: string
      arguments?: string[]
      context?: string
      version?: string
    }
    skill_name?: string
    sql?: string
    params?: string[]
  }
  
  try {
    switch (operation) {
      case 'set':
        if (key && value) {
          await setKeyValue(key, value)
          return { content: `Successfully set key "${key}"` }
        }
        return { content: 'Error: key and value are required' }
        
      case 'get':
        if (key) {
          const val = await getKeyValue(key)
          return { content: val !== null ? `"${key}": "${val}"` : `Key "${key}" not found` }
        }
        return { content: 'Error: key is required' }
        
      case 'delete':
        if (key) {
          await deleteKeyValue(key)
          return { content: `Successfully deleted key "${key}"` }
        }
        return { content: 'Error: key is required' }
        
      case 'list': {
        const keys = await listKeys()
        return { content: `Keys: ${keys.join(', ') || 'empty'}` }
      }
        
      case 'save_skill':
        if (skill) {
          const id = await saveSkill(skill)
          return { content: `Successfully saved skill "${skill.name}" with ID ${id}` }
        }
        return { content: 'Error: skill is required' }
        
      case 'get_skill':
        if (skill_name) {
          const skillData = await getSkill(skill_name)
          if (skillData) {
            return { content: `Skill "${skill_name}":\n${JSON.stringify(skillData, null, 2)}` }
          }
          return { content: `Skill "${skill_name}" not found` }
        }
        return { content: 'Error: skill_name is required' }
        
      case 'list_skills': {
        const skills = await listSkills()
        if (skills.length > 0) {
          return { content: `Skills:\n${skills.map(s => `- ${s.name}: ${s.description}`).join('\n')}` }
        }
        return { content: 'No skills found' }
      }
        
      case 'delete_skill':
        if (skill_name) {
          await deleteSkill(skill_name)
          return { content: `Successfully deleted skill "${skill_name}"` }
        }
        return { content: 'Error: skill_name is required' }
        
      case 'query':
        if (sql) {
          const results = await executeSQL(sql, params || [])
          return { content: `Query results:\n${JSON.stringify(results, null, 2)}` }
        }
        return { content: 'Error: sql is required' }
        
      default:
        return { content: `Unknown operation: ${operation}` }
    }
  } catch (error) {
    return { content: `Error: ${(error as Error).message}` }
  }
}

export const DBTool = {
  name: 'DBTool',
  description: 'A tool for local database operations including key-value storage and skill management',
  schema: toolSchema,
  call,
}