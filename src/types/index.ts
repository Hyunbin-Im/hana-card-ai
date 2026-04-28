export type AnalysisType = 'card' | 'event' | 'ad' | 'ux'

export type Sentiment = 'positive' | 'neutral' | 'negative'

export const SEGMENTS = [
  '2030_직장인',
  '4050_맞벌이',
  '60대_시니어',
  'MZ_프리랜서',
  '2030_1인가구',
  '고소득_전문직',
] as const

export type SegmentName = typeof SEGMENTS[number]

export interface SegmentResult {
  segment: SegmentName
  response_rate: number
  sentiment: Sentiment
  keywords: string[]
  voices: string[]
  insight: string
  ux_issues?: string[]
  dropout_steps?: string[]
}

export interface AnalysisResult {
  id: string
  type: AnalysisType
  title: string
  createdAt: string
  segments: SegmentResult[]
  overall_insight: string
  best_segment: string
  weak_points: string
}

export interface HistoryItem {
  id: string
  type: AnalysisType
  title: string
  createdAt: string
  best_segment: string
  overall_insight: string
}

export interface AnalyzeRequest {
  type: AnalysisType
  title: string
  content: string
  image_base64?: string
  segments: SegmentName[]
  sample_size: number
}

export interface PersonaRecord {
  segment: SegmentName
  text: string
}

export type PersonasData = Record<SegmentName, string[]>
