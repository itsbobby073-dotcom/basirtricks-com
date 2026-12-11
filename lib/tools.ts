import tools from '@/data/tools.json'
export type Tool = { id: string; name: string; category: string; description: string; features: string[]; tutorial: string; link: string }
export const CATEGORIES = ['AI Writing','AI Image Generation','AI Video Generation','AI Voice','AI Coding','AI Research','AI Productivity','AI Design','AI Automation']
export const allTools = tools as Tool[]
export function byCategory(cat: string): Tool[] { return allTools.filter(t => t.category === cat) }
