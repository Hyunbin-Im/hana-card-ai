import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import { HistoryItem, AnalysisType } from '@/types'

const TYPE_META: Record<AnalysisType, { label: string; desc: string; icon: string; color: string }> = {
  card: {
    label: '카드 신상품',
    desc: '신규 카드 발급 의향 및 혜택 매력도 분석',
    icon: '💳',
    color: 'bg-blue-50 border-blue-200 hover:bg-blue-100',
  },
  event: {
    label: '이벤트·프로모션',
    desc: '이벤트 참여 의향 및 프로모션 매력도 분석',
    icon: '🎁',
    color: 'bg-green-50 border-green-200 hover:bg-green-100',
  },
  ad: {
    label: '광고 시안',
    desc: '광고 메시지 공감도 및 행동 유발 가능성 분석',
    icon: '📢',
    color: 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100',
  },
  ux: {
    label: '앱 UX 검증',
    desc: '앱 단계별 이탈 가능성 및 UX 문제점 분석',
    icon: '📱',
    color: 'bg-purple-50 border-purple-200 hover:bg-purple-100',
  },
}

async function getHistory(): Promise<HistoryItem[]> {
  try {
    const resultsDir = path.join(process.cwd(), 'data', 'results')
    if (!fs.existsSync(resultsDir)) return []

    const files = fs.readdirSync(resultsDir)
      .filter(f => f.endsWith('.json') && f !== '.gitkeep')
      .sort((a, b) => Number(b.replace('.json', '')) - Number(a.replace('.json', '')))
      .slice(0, 10)

    return files.map(file => {
      const raw = fs.readFileSync(path.join(resultsDir, file), 'utf-8')
      const result = JSON.parse(raw)
      return {
        id: result.id,
        type: result.type,
        title: result.title,
        createdAt: result.createdAt,
        best_segment: result.best_segment,
        overall_insight: result.overall_insight,
      } as HistoryItem
    })
  } catch {
    return []
  }
}

const TYPE_LABEL: Record<AnalysisType, string> = {
  card: '카드', event: '이벤트', ad: '광고', ux: 'UX',
}

export default async function HomePage() {
  const history = await getHistory()

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">하나카드 AI 소비자 반응조사</h1>
        <p className="text-sm text-gray-500 mt-1">페르소나 기반 세그먼트별 반응 분석 시스템</p>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10">
        <section>
          <h2 className="text-lg font-semibold text-gray-700 mb-4">분석 유형 선택</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.keys(TYPE_META) as AnalysisType[]).map(type => {
              const meta = TYPE_META[type]
              return (
                <Link
                  key={type}
                  href={`/analyze?type=${type}`}
                  className={`block border rounded-xl p-6 transition-colors cursor-pointer ${meta.color}`}
                >
                  <div className="text-3xl mb-3">{meta.icon}</div>
                  <h3 className="text-base font-bold text-gray-800">{meta.label}</h3>
                  <p className="text-sm text-gray-500 mt-1">{meta.desc}</p>
                </Link>
              )
            })}
          </div>
        </section>

        {history.length > 0 && (
          <section className="mt-12">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">최근 분석 히스토리</h2>
            <div className="bg-white rounded-xl border divide-y">
              {history.slice(0, 10).map(item => (
                <Link
                  key={item.id}
                  href={`/results?id=${item.id}`}
                  className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <span className="inline-block text-xs font-medium bg-gray-100 text-gray-600 rounded px-2 py-0.5 mr-2">
                      {TYPE_LABEL[item.type]}
                    </span>
                    <span className="text-sm font-medium text-gray-800">{item.title}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString('ko-KR')}
                    </div>
                    <div className="text-xs text-blue-600 mt-0.5">최고: {item.best_segment}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
