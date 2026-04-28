import { notFound } from 'next/navigation'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import { AnalysisResult } from '@/types'
import SummaryBar from '@/components/SummaryBar'
import SegmentCard from '@/components/SegmentCard'
import UxHeatmap from '@/components/UxHeatmap'

interface Props {
  searchParams: { id?: string }
}

function getResult(id: string): AnalysisResult | null {
  try {
    // id는 숫자만 허용
    if (!/^\d+$/.test(id)) return null
    const filePath = path.join(process.cwd(), 'data', 'results', `${id}.json`)
    // 디렉터리 탈출 방지
    const resolved = path.resolve(filePath)
    const safeDir = path.resolve(process.cwd(), 'data', 'results')
    if (!resolved.startsWith(safeDir)) return null
    if (!fs.existsSync(filePath)) return null
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as AnalysisResult
  } catch {
    return null
  }
}

export default function ResultsPage({ searchParams }: Props) {
  const id = searchParams.id
  if (!id) notFound()

  const result = getResult(id)
  if (!result) notFound()

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">분석 결과</h1>
        <Link href="/" className="text-sm text-blue-600 hover:underline">← 홈으로</Link>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <SummaryBar result={result} />

        {result.type === 'ux' && <UxHeatmap segments={result.segments} />}

        <section>
          <h2 className="font-semibold text-gray-700 mb-4">세그먼트별 반응 분석</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {result.segments
              .sort((a, b) => b.response_rate - a.response_rate)
              .map(seg => (
                <SegmentCard key={seg.segment} segment={seg} />
              ))}
          </div>
        </section>

        <div className="text-center pt-4">
          <Link
            href={`/analyze?type=${result.type}`}
            className="inline-block bg-blue-600 text-white font-semibold px-8 py-3 rounded-xl hover:bg-blue-700 transition-colors"
          >
            다시 분석하기
          </Link>
        </div>
      </div>
    </main>
  )
}
