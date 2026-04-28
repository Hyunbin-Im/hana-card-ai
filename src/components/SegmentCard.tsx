import { SegmentResult, Sentiment } from '@/types'

const SENTIMENT_ICON: Record<Sentiment, string> = {
  positive: '😊', neutral: '😐', negative: '😟',
}
const SENTIMENT_COLOR: Record<Sentiment, string> = {
  positive: 'text-green-600', neutral: 'text-yellow-600', negative: 'text-red-500',
}
const GAUGE_COLOR: Record<Sentiment, string> = {
  positive: 'bg-green-500', neutral: 'bg-yellow-400', negative: 'bg-red-400',
}

interface Props {
  segment: SegmentResult
}

export default function SegmentCard({ segment }: Props) {
  return (
    <div className="bg-white border rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-800">{segment.segment}</h3>
        <span className={`text-lg ${SENTIMENT_COLOR[segment.sentiment]}`}>
          {SENTIMENT_ICON[segment.sentiment]}
        </span>
      </div>

      <div>
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-500">반응율</span>
          <span className="font-bold text-gray-800">{segment.response_rate}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5">
          <div
            className={`h-2.5 rounded-full transition-all ${GAUGE_COLOR[segment.sentiment]}`}
            style={{ width: `${segment.response_rate}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {segment.keywords.map(kw => (
          <span key={kw} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
            {kw}
          </span>
        ))}
      </div>

      <div className="space-y-2">
        {segment.voices.map((voice, i) => (
          <blockquote key={i} className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2 border-l-2 border-blue-300">
            &ldquo;{voice}&rdquo;
          </blockquote>
        ))}
      </div>

      <p className="text-sm text-gray-700 font-medium">{segment.insight}</p>
    </div>
  )
}
