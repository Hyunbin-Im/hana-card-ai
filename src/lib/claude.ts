import Anthropic from '@anthropic-ai/sdk'
import { AnalysisType, AnalysisResult, SegmentName } from '@/types'
import { getSystemPrompt } from './prompts'
import { samplePersonas } from './personas'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

interface CallClaudeParams {
  type: AnalysisType
  title: string
  content: string
  image_base64?: string
  segments: SegmentName[]
  sample_size: number
}

export async function callClaude(params: CallClaudeParams): Promise<Omit<AnalysisResult, 'id' | 'createdAt'>> {
  const { type, title, content, image_base64, segments, sample_size } = params

  const personaSummary = segments.map(seg => {
    const samples = samplePersonas(seg, sample_size)
    return `[세그먼트: ${seg}]\n${samples.slice(0, 5).join('\n')}`
  }).join('\n\n')

  const userText = `분석 유형: ${type}
제목: ${title}
내용: ${content}

=== 페르소나 데이터 ===
${personaSummary}

=== 분석 대상 세그먼트 ===
${segments.join(', ')}

위 페르소나와 분석 대상을 기반으로 각 세그먼트별 반응을 분석해주세요.`

  const userContent: Anthropic.MessageParam['content'] = image_base64
    ? [
        { type: 'text', text: userText },
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: (image_base64.match(/^data:(image\/\w+);base64,/)?.[1] ?? 'image/png') as 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp',
            data: image_base64.replace(/^data:image\/\w+;base64,/, ''),
          },
        },
      ]
    : userText

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: getSystemPrompt(type),
    messages: [{ role: 'user', content: userContent }],
  })

  const textBlock = response.content.find(b => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('Claude 응답에서 텍스트를 찾을 수 없습니다')
  }

  const raw = textBlock.text.trim()
  const jsonStr = raw.startsWith('```') ? raw.replace(/```json?\n?/g, '').replace(/```$/g, '').trim() : raw

  const parsed = JSON.parse(jsonStr)
  return { ...parsed, type, title }
}
