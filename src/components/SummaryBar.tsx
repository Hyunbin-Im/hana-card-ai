import { AnalysisResult, AnalysisType } from '@/types'

const TYPE_LABEL: Record<AnalysisType, string> = {
  card: '카드', event: '이벤트', ad: '광고', ux: 'UX',
}

interface Props {
  result: AnalysisResult
}

export default function SummaryBar({ result }: Props) {
  const avgRate = Math.round(
    result.segments.reduce((sum, s) => sum + s.response_rate, 0) / result.segments.length
  )

  return (
    <div className="bg-white border rounded-xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
          {TYPE_LABEL[result.type]}
        </span>
        <h2 className="text-lg font-bold text-gray-900">{result.title}</h2>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-4">
        <Stat label="평균 반응율" value={`${avgRate}%`} color="text-blue-600" />
        <Stat label="최고 세그먼트" value={result.best_segment} color="text-green-600" />
        <Stat label="핵심 약점" value={result.weak_points} color="text-red-500" small />
      </div>
      <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-4 py-3">
        {result.overall_insight}
      </p>
    </div>
  )
}

function Stat({ label, value, color, small }: {
  label: string
  value: string
  color: string
  small?: boolean
}) {
  return (
    <div className="text-center">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`font-bold ${small ? 'text-sm' : 'text-xl'} ${color}`}>{value}</div>
    </div>
  )
}
