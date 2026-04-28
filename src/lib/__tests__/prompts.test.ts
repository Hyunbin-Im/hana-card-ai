import { getSystemPrompt } from '../prompts'
import { AnalysisType } from '@/types'

const types: AnalysisType[] = ['card', 'event', 'ad', 'ux']

describe('getSystemPrompt', () => {
  types.forEach(type => {
    it(`${type} 타입의 프롬프트를 반환한다`, () => {
      const prompt = getSystemPrompt(type)
      expect(typeof prompt).toBe('string')
      expect(prompt.length).toBeGreaterThan(100)
    })
  })

  it('JSON only 지시사항을 포함한다', () => {
    types.forEach(type => {
      const prompt = getSystemPrompt(type)
      expect(prompt.toLowerCase()).toContain('json')
    })
  })

  it('한국어 응답 지시사항을 포함한다', () => {
    types.forEach(type => {
      const prompt = getSystemPrompt(type)
      expect(prompt).toContain('한국어')
    })
  })
})
