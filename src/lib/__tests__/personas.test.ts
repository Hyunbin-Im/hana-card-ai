import { samplePersonas } from '../personas'

const mockPersonas = {
  '2030_직장인': Array.from({ length: 20 }, (_, i) => `직장인 페르소나 ${i}`),
  '4050_맞벌이': Array.from({ length: 15 }, (_, i) => `맞벌이 페르소나 ${i}`),
  '60대_시니어': [] as string[],
  'MZ_프리랜서': Array.from({ length: 5 }, (_, i) => `프리랜서 페르소나 ${i}`),
  '2030_1인가구': Array.from({ length: 10 }, (_, i) => `1인가구 페르소나 ${i}`),
  '고소득_전문직': Array.from({ length: 8 }, (_, i) => `전문직 페르소나 ${i}`),
}

jest.mock('fs', () => ({
  readFileSync: jest.fn(() => JSON.stringify(mockPersonas)),
}))

jest.mock('path', () => ({
  join: jest.fn(() => '/mock/path/personas.json'),
}))

describe('samplePersonas', () => {
  it('요청한 수만큼 샘플을 반환한다', () => {
    const result = samplePersonas('2030_직장인', 5)
    expect(result).toHaveLength(5)
  })

  it('풀보다 많이 요청하면 전체 풀 크기 이하로 반환한다', () => {
    const result = samplePersonas('MZ_프리랜서', 10)
    expect(result.length).toBeLessThanOrEqual(5)
  })

  it('빈 세그먼트는 빈 배열을 반환한다', () => {
    const result = samplePersonas('60대_시니어', 5)
    expect(result).toEqual([])
  })

  it('반환된 텍스트가 해당 세그먼트 풀에서 나온다', () => {
    const result = samplePersonas('2030_직장인', 3)
    result.forEach(text => {
      expect(mockPersonas['2030_직장인']).toContain(text)
    })
  })
})
