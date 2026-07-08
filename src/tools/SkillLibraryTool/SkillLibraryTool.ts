import {
  saveSkill,
  getSkill,
  listSkills,
  deleteSkill,
  type Skill,
} from '../../services/localDatabase/localDatabase.js'

const toolSchema = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['list', 'get', 'create', 'update', 'delete', 'invoke'],
      description: 'The action to perform on the skill library',
    },
    name: {
      type: 'string',
      description: 'The name of the skill',
    },
    description: {
      type: 'string',
      description: 'A description of what the skill does',
    },
    content: {
      type: 'string',
      description: 'The full content of the skill (YAML frontmatter + markdown)',
    },
    allowed_tools: {
      type: 'array',
      items: { type: 'string' },
      description: 'List of tools this skill is allowed to use',
    },
    when_to_use: {
      type: 'string',
      description: 'When this skill should be used',
    },
    argument_hint: {
      type: 'string',
      description: 'Hint for arguments',
    },
    arguments: {
      type: 'array',
      items: { type: 'string' },
      description: 'List of arguments the skill accepts',
    },
    context: {
      type: 'string',
      description: 'Context type (inline or file)',
    },
    version: {
      type: 'string',
      description: 'Version number',
    },
    input: {
      type: 'object',
      description: 'Input arguments for invoking the skill',
    },
  },
  required: ['action'],
}

function validateInput(input: unknown): { valid: boolean; error?: string } {
  if (typeof input !== 'object' || input === null) {
    return { valid: false, error: 'Input must be an object' }
  }
  
  const { action, name, content } = input as { action?: string; name?: string; content?: string }
  
  if (!action) {
    return { valid: false, error: 'action is required' }
  }
  
  const validActions = ['list', 'get', 'create', 'update', 'delete', 'invoke']
  if (!validActions.includes(action)) {
    return { valid: false, error: `Invalid action: ${action}` }
  }
  
  if (['get', 'update', 'delete', 'invoke'].includes(action) && !name) {
    return { valid: false, error: 'name is required for this action' }
  }
  
  if (['create', 'update'].includes(action) && !content) {
    return { valid: false, error: 'content is required for create/update action' }
  }
  
  return { valid: true }
}

async function call(input: unknown): Promise<{ content: string }> {
  const validation = validateInput(input)
  if (!validation.valid) {
    return { content: `Error: ${validation.error}` }
  }
  
  const {
    action,
    name,
    description,
    content,
    allowed_tools,
    when_to_use,
    argument_hint,
    arguments: args,
    context,
    version,
    input: invokeInput,
  } = input as {
    action: string
    name?: string
    description?: string
    content?: string
    allowed_tools?: string[]
    when_to_use?: string
    argument_hint?: string
    arguments?: string[]
    context?: string
    version?: string
    input?: Record<string, unknown>
  }
  
  try {
    switch (action) {
      case 'list': {
        const skills = await listSkills()
        if (skills.length === 0) {
          return { content: 'No skills in the library.' }
        }
        return {
          content: `Skill Library (${skills.length} skills):\n` +
            skills.map(s => `\n${s.name} (v${s.version || '1.0'})` +
              `${s.description ? `: ${s.description}` : ''}` +
              `${s.allowed_tools ? `\n  Tools: ${s.allowed_tools.join(', ')}` : ''}` +
              `${s.when_to_use ? `\n  When: ${s.when_to_use}` : ''}`
            ).join(''),
        }
      }
      
      case 'get': {
        if (!name) return { content: 'Error: name is required' }
        const skill = await getSkill(name)
        if (!skill) {
          return { content: `Skill "${name}" not found in the library.` }
        }
        return {
          content: `Skill: ${skill.name}\n` +
            `Version: ${skill.version || '1.0'}\n` +
            `Description: ${skill.description || 'No description'}\n` +
            `Context: ${skill.context || 'inline'}\n` +
            `${skill.allowed_tools ? `Allowed Tools: ${skill.allowed_tools.join(', ')}\n` : ''}` +
            `${skill.when_to_use ? `When to Use: ${skill.when_to_use}\n` : ''}` +
            `${skill.argument_hint ? `Argument Hint: ${skill.argument_hint}\n` : ''}` +
            `${skill.arguments ? `Arguments: ${skill.arguments.join(', ')}\n` : ''}` +
            `\n---\n\n${skill.content}`,
        }
      }
      
      case 'create': {
        if (!name || !content) return { content: 'Error: name and content are required' }
        const existing = await getSkill(name)
        if (existing) {
          return { content: `Skill "${name}" already exists. Use 'update' action to modify it.` }
        }
        
        const skillData: Skill = {
          name,
          description: description || undefined,
          content,
          allowed_tools: allowed_tools || undefined,
          when_to_use: when_to_use || undefined,
          argument_hint: argument_hint || undefined,
          arguments: args || undefined,
          context: context || 'inline',
          version: version || '1.0',
          source: 'local',
        }
        
        const id = await saveSkill(skillData)
        return { content: `Skill "${name}" created successfully with ID ${id}.` }
      }
      
      case 'update': {
        if (!name || !content) return { content: 'Error: name and content are required' }
        const existing = await getSkill(name)
        if (!existing) {
          return { content: `Skill "${name}" not found. Use 'create' action to add it.` }
        }
        
        const currentVersion = existing.version || '1.0'
        const [major, minor] = currentVersion.split('.').map(Number)
        const newVersion = `${major}.${minor + 1}`
        
        const skillData: Skill = {
          name,
          description: description !== undefined ? description : existing.description,
          content,
          allowed_tools: allowed_tools !== undefined ? allowed_tools : existing.allowed_tools,
          when_to_use: when_to_use !== undefined ? when_to_use : existing.when_to_use,
          argument_hint: argument_hint !== undefined ? argument_hint : existing.argument_hint,
          arguments: args !== undefined ? args : existing.arguments,
          context: context !== undefined ? context : existing.context,
          version: newVersion,
          source: existing.source,
        }
        
        const id = await saveSkill(skillData)
        return { content: `Skill "${name}" updated successfully to version ${newVersion} (ID ${id}).` }
      }
      
      case 'delete': {
        if (!name) return { content: 'Error: name is required' }
        const skill = await getSkill(name)
        if (!skill) {
          return { content: `Skill "${name}" not found in the library.` }
        }
        
        await deleteSkill(name)
        return { content: `Skill "${name}" deleted successfully.` }
      }
      
      case 'invoke': {
        if (!name) return { content: 'Error: name is required' }
        const skill = await getSkill(name)
        if (!skill) {
          return { content: `Skill "${name}" not found in the library.` }
        }
        
        return {
          content: `Invoking Skill: ${skill.name}\n` +
            `Version: ${skill.version || '1.0'}\n` +
            `${invokeInput ? `Input: ${JSON.stringify(invokeInput, null, 2)}\n` : ''}` +
            `\n---\n\n${skill.content}\n` +
            `\n---\n\nTo execute this skill, follow the instructions above using the appropriate tools.`,
        }
      }
      
      default:
        return { content: `Unknown action: ${action}` }
    }
  } catch (error) {
    return { content: `Error: ${(error as Error).message}` }
  }
}

export const SkillLibraryTool = {
  name: 'SkillLibraryTool',
  description: 'A tool for managing the local skill library - create, read, update, delete, and invoke skills',
  schema: toolSchema,
  call,
}