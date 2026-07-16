import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { clientIp, isRateLimited } from '@/lib/rateLimit'
import { AnalysisResult, HistoryItem } from '@/types'

const RESULTS_DIR = path.join(process.cwd(), 'data', 'results')

export async function GET(req: NextRequest) {
  try {
    if (isRateLimited(`history:${clientIp(req)}`, 30)) {
      return NextResponse.json([], { status: 429 })
    }

    if (!fs.existsSync(RESULTS_DIR)) {
      return NextResponse.json([])
    }

    const files = fs.readdirSync(RESULTS_DIR)
      .filter(f => f.endsWith('.json') && f !== '.gitkeep')
      .sort((a, b) => Number(b.replace('.json', '')) - Number(a.replace('.json', '')))
      .slice(0, 20)

    const items: HistoryItem[] = files.map(file => {
      const raw = fs.readFileSync(path.join(RESULTS_DIR, file), 'utf-8')
      const result: AnalysisResult = JSON.parse(raw)
      return {
        id: result.id,
        type: result.type,
        title: result.title,
        createdAt: result.createdAt,
        best_segment: result.best_segment,
        overall_insight: result.overall_insight,
      }
    })

    return NextResponse.json(items)
  } catch (err) {
    console.error('/api/history error:', err)
    return NextResponse.json([], { status: 500 })
  }
}
