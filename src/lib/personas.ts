import fs from 'fs'
import path from 'path'
import { PersonasData, SegmentName } from '@/types'

let cached: PersonasData | null = null

function loadPersonas(): PersonasData {
  if (cached) return cached
  const filePath = path.join(process.cwd(), 'data', 'personas.json')
  const raw = fs.readFileSync(filePath, 'utf-8')
  cached = JSON.parse(raw) as PersonasData
  return cached
}

export function samplePersonas(segment: SegmentName, count: number): string[] {
  const personas = loadPersonas()
  const pool = personas[segment] ?? []
  if (pool.length === 0) return []
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, Math.min(count, pool.length))
}
