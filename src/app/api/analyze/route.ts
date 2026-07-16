import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { callClaude } from '@/lib/claude'
import { clientIp, isRateLimited } from '@/lib/rateLimit'
import { AnalyzeRequest, AnalysisResult } from '@/types'

const RESULTS_DIR = path.join(process.cwd(), 'data', 'results')

function ensureResultsDir() {
  if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true })
  }
}

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(`analyze:${clientIp(req)}`, 5)) {
      return NextResponse.json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요' }, { status: 429 })
    }

    const body: AnalyzeRequest = await req.json()
    const { type, title, content, image_base64, segments } = body
    const sample_size = Math.max(1, Math.min(Number(body.sample_size) || 10, 30))

    if (!type || !title || !content || !segments?.length) {
      return NextResponse.json({ error: '필수 필드가 누락되었습니다' }, { status: 400 })
    }

    const analysisData = await callClaude({ type, title, content, image_base64, segments, sample_size })

    const id = String(Date.now())
    const result: AnalysisResult = {
      ...analysisData,
      id,
      createdAt: new Date().toISOString(),
    }

    ensureResultsDir()
    fs.writeFileSync(
      path.join(RESULTS_DIR, `${id}.json`),
      JSON.stringify(result, null, 2),
      'utf-8'
    )

    return NextResponse.json(result)
  } catch (err) {
    console.error('/api/analyze error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '분석 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
