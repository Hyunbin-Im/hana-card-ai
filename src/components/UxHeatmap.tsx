import { SegmentResult } from '@/types'

interface Props {
  segments: SegmentResult[]
}

function dropoutColor(rate: number): string {
  if (rate >= 70) return 'bg-red-500 text-white'
  if (rate >= 50) return 'bg-orange-400 text-white'
  if (rate >= 30) return 'bg-yellow-300 text-gray-800'
  return 'bg-green-100 text-gray-700'
}

export default function UxHeatmap({ segments }: Props) {
  const allSteps = Array.from(
    new Set(segments.flatMap(s => s.dropout_steps ?? []))
  )

  if (allSteps.length === 0) return null

  return (
    <div className="bg-white border rounded-xl p-6">
      <h3 className="font-bold text-gray-800 mb-4">단계별 이탈 예상 히트맵</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              <th className="text-left py-2 pr-4 text-gray-500 font-medium">세그먼트</th>
              {allSteps.map(step => (
                <th key={step} className="px-2 py-2 text-center text-gray-500 font-medium whitespace-nowrap">
                  {step}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {segments.map(seg => (
              <tr key={seg.segment}>
                <td className="py-2 pr-4 font-medium text-gray-700 whitespace-nowrap">
                  {seg.segment}
                </td>
                {allSteps.map(step => {
                  const isDropout = (seg.dropout_steps ?? []).includes(step)
                  const rate = isDropout ? seg.response_rate : 0
                  return (
                    <td key={step} className="px-2 py-1 text-center">
                      <span className={`inline-block rounded px-2 py-1 text-xs font-medium ${
                        isDropout ? dropoutColor(100 - rate) : 'bg-gray-50 text-gray-300'
                      }`}>
                        {isDropout ? '이탈' : '-'}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {segments.some(s => (s.ux_issues ?? []).length > 0) && (
        <div className="mt-6">
          <h4 className="font-semibold text-gray-700 mb-3">UX 문제점</h4>
          <div className="space-y-3">
            {segments.filter(s => (s.ux_issues ?? []).length > 0).map(seg => (
              <div key={seg.segment}>
                <span className="text-xs font-medium text-gray-500">{seg.segment}</span>
                <ul className="mt-1 space-y-1">
                  {(seg.ux_issues ?? []).map((issue, i) => (
                    <li key={i} className="text-sm text-red-600 flex items-start gap-1">
                      <span className="mt-0.5">•</span>{issue}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
