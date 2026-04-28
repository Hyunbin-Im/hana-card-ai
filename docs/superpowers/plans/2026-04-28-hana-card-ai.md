# 하나카드 AI 소비자 반응조사 + UX 검증 시스템 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** NVIDIA Nemotron-Personas-Korea 페르소나 데이터 기반으로 4가지 분석 유형별 소비자 반응을 Claude API로 시뮬레이션하고 결과를 시각화하는 Next.js 14 웹앱 구축.

**Architecture:** Next.js 14 App Router 단일 앱. 프론트엔드 페이지 3개(메인/폼/결과) + API Routes 2개(분석/히스토리). Claude API 호출은 서버 사이드 API Route에서만 수행. 분석 결과는 `data/results/{timestamp}.json`에 파일로 영속.

**Tech Stack:** Next.js 14, TypeScript, TailwindCSS, @anthropic-ai/sdk, Python(datasets, pandas - 데이터 다운로드 전용), Jest + Testing Library

---

## File Map

| 파일 | 역할 |
|------|------|
| `scripts/download_personas.py` | HuggingFace 데이터셋 다운로드 → personas.json 생성 |
| `data/personas.json` | 세그먼트별 페르소나 텍스트 (스크립트 생성) |
| `data/results/` | 분석 결과 JSON 파일 저장 디렉토리 |
| `src/types/index.ts` | 공유 TypeScript 타입 정의 |
| `src/lib/personas.ts` | personas.json 로드 + 세그먼트별 샘플링 |
| `src/lib/prompts.ts` | type별 Claude 시스템 프롬프트 반환 |
| `src/lib/claude.ts` | Anthropic SDK 래퍼 (Vision 포함) |
| `src/app/api/analyze/route.ts` | POST /api/analyze — Claude 호출 + 결과 저장 |
| `src/app/api/history/route.ts` | GET /api/history — 결과 목록 반환 |
| `src/app/page.tsx` | 메인 페이지: 분석 유형 카드 + 히스토리 |
| `src/app/analyze/page.tsx` | 입력 폼 (type별 동적 필드, Client Component) |
| `src/components/SummaryBar.tsx` | 결과 상단 요약 바 |
| `src/components/SegmentCard.tsx` | 세그먼트별 결과 카드 |
| `src/components/UxHeatmap.tsx` | UX 단계별 이탈율 히트맵 테이블 |
| `src/app/results/page.tsx` | 결과 페이지: 요약 + 세그먼트 카드 그리드 |
| `.env.local` | ANTHROPIC_API_KEY |
| `README.md` | 실행 방법 |

---

## Task 1: Next.js 프로젝트 초기화

**Files:**
- Create: `hana-card-ai/` (Next.js 앱 루트)
- Create: `.env.local`
- Create: `data/results/.gitkeep`

- [ ] **Step 1: Next.js 14 앱 생성**

```bash
cd C:/Users/user
npx create-next-app@14 hana-card-ai \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --no-turbopack
cd hana-card-ai
```

- [ ] **Step 2: Anthropic SDK + 유틸 패키지 설치**

```bash
npm install @anthropic-ai/sdk
npm install --save-dev jest @testing-library/react @testing-library/jest-dom jest-environment-jsdom @types/jest ts-jest
```

- [ ] **Step 3: Jest 설정 파일 생성**

`jest.config.ts` 파일 생성:
```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  coverageProvider: 'v8',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
}

export default createJestConfig(config)
```

`jest.setup.ts` 파일 생성:
```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 4: data 디렉토리 + .env.local 생성**

```bash
mkdir -p data/results
touch data/results/.gitkeep
```

`.env.local` 파일 생성:
```
ANTHROPIC_API_KEY=your_key_here
```

- [ ] **Step 5: scripts 디렉토리 생성**

```bash
mkdir -p scripts
```

- [ ] **Step 6: 앱 기동 확인**

```bash
npm run dev
```
Expected: `http://localhost:3000` 에서 Next.js 기본 페이지 표시

- [ ] **Step 7: 커밋**

```bash
git add -A
git commit -m "chore: initialize Next.js 14 project with TailwindCSS and Anthropic SDK"
```

---

## Task 2: TypeScript 공유 타입 정의

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: 타입 파일 작성**

`src/types/index.ts`:
```typescript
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
```

- [ ] **Step 2: 커밋**

```bash
git add src/types/index.ts
git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: Python 데이터셋 다운로드 스크립트

**Files:**
- Create: `scripts/download_personas.py`

- [ ] **Step 1: Python 패키지 설치**

```bash
pip install datasets pandas
```
Expected: 설치 완료 메시지

- [ ] **Step 2: 스크립트 작성**

`scripts/download_personas.py`:
```python
from datasets import load_dataset
import pandas as pd
import json
import random
import re

dataset = load_dataset("nvidia/Nemotron-Personas-Korea")
df = dataset["train"].to_pandas()

print("=== 컬럼 목록 ===")
print(df.columns.tolist())
print("\n=== 샘플 2개 ===")
print(df.head(2).to_dict())
print(f"\n총 행 수: {len(df)}")

# 페르소나 텍스트 컬럼 자동 탐지 (가장 긴 텍스트 컬럼)
text_col = max(
    [c for c in df.columns if df[c].dtype == object],
    key=lambda c: df[c].str.len().mean()
)
print(f"\n페르소나 텍스트 컬럼: {text_col}")

SEGMENTS = {
    "2030_직장인": ["직장인", "회사원", "사무직", "20대", "30대", "직장"],
    "4050_맞벌이": ["맞벌이", "40대", "50대", "부부", "기혼", "자녀"],
    "60대_시니어": ["60대", "시니어", "은퇴", "노인", "어르신", "60"],
    "MZ_프리랜서": ["프리랜서", "MZ", "재택", "독립", "창작", "디자이너", "개발자"],
    "2030_1인가구": ["1인가구", "혼자", "싱글", "자취", "독립", "20대", "30대"],
    "고소득_전문직": ["의사", "변호사", "전문직", "고소득", "임원", "CEO", "CTO"],
}

def classify(text: str) -> str | None:
    text_lower = str(text).lower()
    for segment, keywords in SEGMENTS.items():
        if any(kw in text_lower for kw in keywords):
            return segment
    return None

df["segment"] = df[text_col].apply(classify)

classified = df[df["segment"].notna()]
unclassified = df[df["segment"].isna()]

print("\n=== 세그먼트별 분류 결과 ===")
print(classified["segment"].value_counts())
print(f"미분류: {len(unclassified)}")

result: dict[str, list[str]] = {seg: [] for seg in SEGMENTS}

for seg in SEGMENTS:
    pool = classified[classified["segment"] == seg][text_col].tolist()
    sampled = random.sample(pool, min(100, len(pool)))
    result[seg] = sampled

# 부족한 세그먼트를 미분류 데이터로 보충
for seg in SEGMENTS:
    deficit = 100 - len(result[seg])
    if deficit > 0 and len(unclassified) > 0:
        extra = unclassified[text_col].sample(min(deficit, len(unclassified))).tolist()
        result[seg].extend(extra)
        print(f"  {seg}: 미분류에서 {len(extra)}개 보충 → 총 {len(result[seg])}개")

import os
os.makedirs("data", exist_ok=True)
with open("data/personas.json", "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print("\n✅ data/personas.json 저장 완료")
for seg, items in result.items():
    print(f"  {seg}: {len(items)}개")
```

- [ ] **Step 3: 스크립트 실행**

```bash
cd C:/Users/user/hana-card-ai
python scripts/download_personas.py
```
Expected:
```
=== 컬럼 목록 ===
[...실제 컬럼명 출력...]
✅ data/personas.json 저장 완료
  2030_직장인: N개
  ...
```

- [ ] **Step 4: 결과 확인**

```bash
python -c "import json; d=json.load(open('data/personas.json')); [print(k, len(v)) for k,v in d.items()]"
```
Expected: 각 세그먼트별 샘플 수 출력

- [ ] **Step 5: 커밋**

```bash
git add scripts/download_personas.py data/personas.json
git commit -m "feat: add persona download script and generated personas.json"
```

---

## Task 4: 페르소나 라이브러리 (+ 유닛 테스트)

**Files:**
- Create: `src/lib/personas.ts`
- Create: `src/lib/__tests__/personas.test.ts`

- [ ] **Step 1: 테스트 먼저 작성**

`src/lib/__tests__/personas.test.ts`:
```typescript
import { samplePersonas } from '../personas'

const mockPersonas = {
  '2030_직장인': Array.from({ length: 20 }, (_, i) => `직장인 페르소나 ${i}`),
  '4050_맞벌이': Array.from({ length: 15 }, (_, i) => `맞벌이 페르소나 ${i}`),
  '60대_시니어': [],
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

  it('풀보다 많이 요청하면 전체를 반환한다', () => {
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
```

- [ ] **Step 2: 테스트 실패 확인**

```bash
npx jest src/lib/__tests__/personas.test.ts
```
Expected: FAIL — `samplePersonas` not found

- [ ] **Step 3: 구현 작성**

`src/lib/personas.ts`:
```typescript
import fs from 'fs'
import path from 'path'
import { PersonasData, SegmentName } from '@/types'

let cached: PersonasData | null = null

function loadPersonas(): PersonasData {
  if (cached) return cached
  const filePath = path.join(process.cwd(), 'data', 'personas.json')
  const raw = fs.readFileSync(filePath, 'utf-8')
  cached = JSON.parse(raw) as PersonasData
  return cached
}

export function samplePersonas(segment: SegmentName, count: number): string[] {
  const personas = loadPersonas()
  const pool = personas[segment] ?? []
  if (pool.length === 0) return []
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, Math.min(count, pool.length))
}
```

- [ ] **Step 4: 테스트 통과 확인**

```bash
npx jest src/lib/__tests__/personas.test.ts
```
Expected: PASS (4 tests)

- [ ] **Step 5: 커밋**

```bash
git add src/lib/personas.ts src/lib/__tests__/personas.test.ts
git commit -m "feat: add persona sampling library with tests"
```

---

## Task 5: Claude 프롬프트 라이브러리 (+ 유닛 테스트)

**Files:**
- Create: `src/lib/prompts.ts`
- Create: `src/lib/__tests__/prompts.test.ts`

- [ ] **Step 1: 테스트 먼저 작성**

`src/lib/__tests__/prompts.test.ts`:
```typescript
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
```

- [ ] **Step 2: 테스트 실패 확인**

```bash
npx jest src/lib/__tests__/prompts.test.ts
```
Expected: FAIL — `getSystemPrompt` not found

- [ ] **Step 3: 구현 작성**

`src/lib/prompts.ts`:
```typescript
import { AnalysisType } from '@/types'

const BASE_INSTRUCTION = `
반드시 JSON만 반환하고 다른 텍스트는 절대 포함하지 마세요.
모든 텍스트 값은 한국어로 작성하세요.
response_rate는 0~100 사이의 정수입니다.
voices는 해당 세그먼트 페르소나가 실제로 할 법한 자연스러운 발화 2~3개입니다.

응답 JSON 스키마:
{
  "segments": [
    {
      "segment": "세그먼트명",
      "response_rate": 숫자,
      "sentiment": "positive"|"neutral"|"negative",
      "keywords": ["키워드1", "키워드2", "키워드3"],
      "voices": ["발화1", "발화2"],
      "insight": "세그먼트 핵심 인사이트"
    }
  ],
  "overall_insight": "종합 인사이트",
  "best_segment": "반응율 최고 세그먼트명",
  "weak_points": "개선 필요 사항"
}
`

const UX_EXTRA_SCHEMA = `
ux 타입 추가 필드 (각 segment 객체에 포함):
  "ux_issues": ["단계별 UX 문제점 목록"],
  "dropout_steps": ["이탈 예상 단계명 목록"]
`

const PROMPTS: Record<AnalysisType, string> = {
  card: `당신은 하나카드의 신규 카드 상품 소비자 반응 분석 전문가입니다.
제공된 페르소나 프로필과 카드 상품 정보를 바탕으로 각 세그먼트별 발급 의향과 혜택 매력도를 분석하세요.
페르소나의 라이프스타일, 소비 패턴, 금융 니즈를 고려하여 반응율과 인사이트를 도출하세요.
${BASE_INSTRUCTION}`,

  event: `당신은 하나카드의 이벤트·프로모션 소비자 반응 분석 전문가입니다.
제공된 페르소나 프로필과 이벤트 정보를 바탕으로 각 세그먼트별 참여 의향과 프로모션 매력도를 분석하세요.
이벤트 혜택의 실용성, 참여 조건의 접근성, 보상 가치를 세그먼트 특성에 맞게 평가하세요.
${BASE_INSTRUCTION}`,

  ad: `당신은 하나카드의 광고 효과 분석 전문가입니다.
제공된 페르소나 프로필과 광고 시안 정보를 바탕으로 각 세그먼트별 메시지 공감도와 행동 유발 가능성을 분석하세요.
캐치프레이즈의 임팩트, 메시지 명확성, 채널 적합성을 세그먼트 관점에서 평가하세요.
${BASE_INSTRUCTION}`,

  ux: `당신은 하나카드 앱의 UX 전문가입니다.
제공된 페르소나 프로필과 앱 사용 프로세스를 바탕으로 각 세그먼트별 단계별 이탈 가능성과 UX 문제점을 분석하세요.
페르소나의 디지털 리터러시, 사용 목적, pain point를 고려하여 개선 권고사항을 도출하세요.
${BASE_INSTRUCTION}
${UX_EXTRA_SCHEMA}`,
}

export function getSystemPrompt(type: AnalysisType): string {
  return PROMPTS[type]
}
```

- [ ] **Step 4: 테스트 통과 확인**

```bash
npx jest src/lib/__tests__/prompts.test.ts
```
Expected: PASS (6 tests)

- [ ] **Step 5: 커밋**

```bash
git add src/lib/prompts.ts src/lib/__tests__/prompts.test.ts
git commit -m "feat: add type-specific Claude system prompts with tests"
```

---

## Task 6: Claude API 클라이언트

**Files:**
- Create: `src/lib/claude.ts`

- [ ] **Step 1: claude.ts 작성**

`src/lib/claude.ts`:
```typescript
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
            media_type: 'image/png',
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
```

- [ ] **Step 2: 커밋**

```bash
git add src/lib/claude.ts
git commit -m "feat: add Claude API client wrapper with Vision support"
```

---

## Task 7: API Route — POST /api/analyze

**Files:**
- Create: `src/app/api/analyze/route.ts`

- [ ] **Step 1: route.ts 작성**

`src/app/api/analyze/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { callClaude } from '@/lib/claude'
import { AnalyzeRequest, AnalysisResult } from '@/types'

const RESULTS_DIR = path.join(process.cwd(), 'data', 'results')

function ensureResultsDir() {
  if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: AnalyzeRequest = await req.json()
    const { type, title, content, image_base64, segments, sample_size } = body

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
```

- [ ] **Step 2: 커밋**

```bash
git add src/app/api/analyze/route.ts
git commit -m "feat: add POST /api/analyze endpoint"
```

---

## Task 8: API Route — GET /api/history

**Files:**
- Create: `src/app/api/history/route.ts`

- [ ] **Step 1: route.ts 작성**

`src/app/api/history/route.ts`:
```typescript
import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'
import { AnalysisResult, HistoryItem } from '@/types'

const RESULTS_DIR = path.join(process.cwd(), 'data', 'results')

export async function GET() {
  try {
    if (!fs.existsSync(RESULTS_DIR)) {
      return NextResponse.json([])
    }

    const files = fs.readdirSync(RESULTS_DIR)
      .filter(f => f.endsWith('.json') && f !== '.gitkeep')
      .sort((a, b) => Number(b.replace('.json', '')) - Number(a.replace('.json', '')))
      .slice(0, 20)

    const items: HistoryItem[] = files.map(file => {
      const raw = fs.readFileSync(path.join(RESULTS_DIR, file), 'utf-8')
      const result: AnalysisResult = JSON.parse(raw)
      return {
        id: result.id,
        type: result.type,
        title: result.title,
        createdAt: result.createdAt,
        best_segment: result.best_segment,
        overall_insight: result.overall_insight,
      }
    })

    return NextResponse.json(items)
  } catch (err) {
    console.error('/api/history error:', err)
    return NextResponse.json([], { status: 500 })
  }
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/app/api/history/route.ts
git commit -m "feat: add GET /api/history endpoint"
```

---

## Task 9: 메인 페이지 (`/`)

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/globals.css` (필요 시)

- [ ] **Step 1: 메인 페이지 작성**

`src/app/page.tsx`:
```typescript
import Link from 'next/link'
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
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/history`, {
      cache: 'no-store',
    })
    if (!res.ok) return []
    return res.json()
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
```

- [ ] **Step 2: `NEXT_PUBLIC_BASE_URL` 환경변수 추가**

`.env.local`에 추가:
```
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

- [ ] **Step 3: 브라우저 확인**

`npm run dev` 실행 후 `http://localhost:3000` 접속.
Expected: 4개 분석 유형 카드 표시, 히스토리 섹션 (없으면 숨겨짐)

- [ ] **Step 4: 커밋**

```bash
git add src/app/page.tsx .env.local
git commit -m "feat: add main page with analysis type cards and history"
```

---

## Task 10: 입력 폼 페이지 (`/analyze`)

**Files:**
- Create: `src/app/analyze/page.tsx`

- [ ] **Step 1: analyze 페이지 작성**

`src/app/analyze/page.tsx`:
```typescript
'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { useState, Suspense } from 'react'
import { AnalysisType, SegmentName, SEGMENTS } from '@/types'

const TYPE_LABELS: Record<AnalysisType, string> = {
  card: '카드 신상품', event: '이벤트·프로모션', ad: '광고 시안', ux: '앱 UX 검증',
}

function AnalyzeForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const type = (searchParams.get('type') as AnalysisType) || 'card'

  const [selectedSegments, setSelectedSegments] = useState<SegmentName[]>([...SEGMENTS])
  const [sampleSize, setSampleSize] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // type별 필드 상태
  const [cardName, setCardName] = useState('')
  const [annualFee, setAnnualFee] = useState('')
  const [benefits, setBenefits] = useState('')
  const [eventName, setEventName] = useState('')
  const [period, setPeriod] = useState('')
  const [condition, setCondition] = useState('')
  const [catchphrase, setCatchphrase] = useState('')
  const [message, setMessage] = useState('')
  const [channel, setChannel] = useState('')
  const [uxSteps, setUxSteps] = useState('')
  const [imageBase64, setImageBase64] = useState<string | undefined>()

  const toggleSegment = (seg: SegmentName) => {
    setSelectedSegments(prev =>
      prev.includes(seg) ? prev.filter(s => s !== seg) : [...prev, seg]
    )
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImageBase64(reader.result as string)
    reader.readAsDataURL(file)
  }

  const buildRequestBody = () => {
    let title = '', content = ''
    if (type === 'card') {
      title = cardName
      content = `연회비: ${annualFee}\n주요 혜택: ${benefits}`
    } else if (type === 'event') {
      title = eventName
      content = `기간: ${period}\n혜택: ${benefits}\n참여 조건: ${condition}`
    } else if (type === 'ad') {
      title = catchphrase
      content = `주요 메시지: ${message}\n광고 채널: ${channel}`
    } else {
      title = 'UX 검증'
      content = uxSteps
    }
    return { type, title, content, segments: selectedSegments, sample_size: sampleSize,
      ...(type === 'ux' && imageBase64 ? { image_base64: imageBase64 } : {}) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedSegments.length === 0) { setError('세그먼트를 하나 이상 선택하세요'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildRequestBody()),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || '분석 실패')
      router.push(`/results?id=${data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '오류가 발생했습니다')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-bold text-gray-900">{TYPE_LABELS[type]} 분석</h1>
      </header>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-6 py-10 space-y-8">
        {/* type별 필드 */}
        <section className="bg-white rounded-xl border p-6 space-y-4">
          <h2 className="font-semibold text-gray-700">분석 내용</h2>

          {type === 'card' && (
            <>
              <Field label="카드명" value={cardName} onChange={setCardName} required />
              <Field label="연회비" value={annualFee} onChange={setAnnualFee} placeholder="예: 15,000원" />
              <TextArea label="주요 혜택" value={benefits} onChange={setBenefits} required />
            </>
          )}
          {type === 'event' && (
            <>
              <Field label="이벤트명" value={eventName} onChange={setEventName} required />
              <Field label="기간" value={period} onChange={setPeriod} placeholder="예: 2026.05.01~05.31" />
              <TextArea label="혜택" value={benefits} onChange={setBenefits} required />
              <Field label="참여 조건" value={condition} onChange={setCondition} />
            </>
          )}
          {type === 'ad' && (
            <>
              <Field label="캐치프레이즈" value={catchphrase} onChange={setCatchphrase} required />
              <TextArea label="주요 메시지" value={message} onChange={setMessage} required />
              <Field label="광고 채널" value={channel} onChange={setChannel} placeholder="예: 유튜브, 인스타그램" />
            </>
          )}
          {type === 'ux' && (
            <>
              <TextArea
                label="프로세스 단계 (단계별로 줄바꿈)"
                value={uxSteps}
                onChange={setUxSteps}
                rows={6}
                placeholder={'1단계: 앱 실행\n2단계: 로그인\n3단계: 카드 신청 메뉴 진입\n...'}
                required
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  화면 시안 이미지 (선택)
                </label>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="text-sm" />
                {imageBase64 && (
                  <img src={imageBase64} alt="업로드된 시안" className="mt-2 max-h-40 rounded border" />
                )}
              </div>
            </>
          )}
        </section>

        {/* 세그먼트 선택 */}
        <section className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-700 mb-3">분석 세그먼트 선택</h2>
          <div className="grid grid-cols-2 gap-2">
            {SEGMENTS.map(seg => (
              <label key={seg} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedSegments.includes(seg)}
                  onChange={() => toggleSegment(seg)}
                  className="rounded"
                />
                {seg}
              </label>
            ))}
          </div>
        </section>

        {/* 샘플 수 슬라이더 */}
        <section className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-700 mb-3">샘플 수: {sampleSize}명</h2>
          <input
            type="range" min={5} max={30} value={sampleSize}
            onChange={e => setSampleSize(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>5명 (빠름)</span><span>30명 (정밀)</span>
          </div>
        </section>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? '분석 중...' : '분석 시작'}
        </button>
      </form>
    </main>
  )
}

function Field({ label, value, onChange, placeholder, required }: {
  label: string; value: string; onChange: (v: string) => void
  placeholder?: string; required?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type="text" value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} required={required}
        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
    </div>
  )
}

function TextArea({ label, value, onChange, placeholder, rows, required }: {
  label: string; value: string; onChange: (v: string) => void
  placeholder?: string; rows?: number; required?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <textarea
        value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} rows={rows || 3} required={required}
        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
      />
    </div>
  )
}

export default function AnalyzePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">로딩 중...</div>}>
      <AnalyzeForm />
    </Suspense>
  )
}
```

- [ ] **Step 2: 브라우저 확인**

`http://localhost:3000/analyze?type=card` 접속.
Expected: 카드명/연회비/혜택 필드 + 세그먼트 체크박스 + 슬라이더 표시

`http://localhost:3000/analyze?type=ux` 접속.
Expected: textarea + 이미지 업로드 필드 표시

- [ ] **Step 3: 커밋**

```bash
git add src/app/analyze/page.tsx
git commit -m "feat: add analyze form page with type-based dynamic fields"
```

---

## Task 11: 결과 컴포넌트 — SummaryBar

**Files:**
- Create: `src/components/SummaryBar.tsx`

- [ ] **Step 1: SummaryBar 작성**

`src/components/SummaryBar.tsx`:
```typescript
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
  label: string; value: string; color: string; small?: boolean
}) {
  return (
    <div className="text-center">
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`font-bold ${small ? 'text-sm' : 'text-xl'} ${color}`}>{value}</div>
    </div>
  )
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/components/SummaryBar.tsx
git commit -m "feat: add SummaryBar component"
```

---

## Task 12: 결과 컴포넌트 — SegmentCard

**Files:**
- Create: `src/components/SegmentCard.tsx`

- [ ] **Step 1: SegmentCard 작성**

`src/components/SegmentCard.tsx`:
```typescript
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
      {/* 헤더: 이름 + 감성 */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-800">{segment.segment}</h3>
        <span className={`text-lg ${SENTIMENT_COLOR[segment.sentiment]}`}>
          {SENTIMENT_ICON[segment.sentiment]}
        </span>
      </div>

      {/* 반응율 게이지 */}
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

      {/* 키워드 태그 */}
      <div className="flex flex-wrap gap-1.5">
        {segment.keywords.map(kw => (
          <span key={kw} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
            {kw}
          </span>
        ))}
      </div>

      {/* 페르소나 보이스 */}
      <div className="space-y-2">
        {segment.voices.map((voice, i) => (
          <blockquote key={i} className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2 border-l-2 border-blue-300">
            "{voice}"
          </blockquote>
        ))}
      </div>

      {/* 인사이트 */}
      <p className="text-sm text-gray-700 font-medium">{segment.insight}</p>
    </div>
  )
}
```

- [ ] **Step 2: 커밋**

```bash
git add src/components/SegmentCard.tsx
git commit -m "feat: add SegmentCard component with gauge bar and keyword tags"
```

---

## Task 13: 결과 컴포넌트 — UxHeatmap

**Files:**
- Create: `src/components/UxHeatmap.tsx`

- [ ] **Step 1: UxHeatmap 작성**

`src/components/UxHeatmap.tsx`:
```typescript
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

      {/* UX 문제점 */}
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
```

- [ ] **Step 2: 커밋**

```bash
git add src/components/UxHeatmap.tsx
git commit -m "feat: add UxHeatmap component for UX dropout visualization"
```

---

## Task 14: 결과 페이지 (`/results`)

**Files:**
- Create: `src/app/results/page.tsx`

- [ ] **Step 1: results 페이지 작성**

`src/app/results/page.tsx`:
```typescript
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
    const filePath = path.join(process.cwd(), 'data', 'results', `${id}.json`)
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
        {/* 요약 바 */}
        <SummaryBar result={result} />

        {/* UX 히트맵 (ux 타입만) */}
        {result.type === 'ux' && <UxHeatmap segments={result.segments} />}

        {/* 세그먼트 카드 그리드 */}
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

        {/* 다시 분석 버튼 */}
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
```

- [ ] **Step 2: 브라우저 확인**

`npm run dev` 후 실제 분석 1회 실행해서 결과 페이지 확인.
Expected:
- 요약 바에 평균 반응율 / 최고 세그먼트 / 약점 표시
- 세그먼트 카드 그리드 (반응율 내림차순)
- ux 타입 실행 시 히트맵 섹션 표시

- [ ] **Step 3: 커밋**

```bash
git add src/app/results/page.tsx
git commit -m "feat: add results page with segment grid, summary bar, and UX heatmap"
```

---

## Task 15: README 작성

**Files:**
- Create: `README.md`

- [ ] **Step 1: README 작성**

`README.md`:
```markdown
# 하나카드 AI 소비자 반응조사 + UX 검증 시스템

NVIDIA Nemotron-Personas-Korea 페르소나 기반으로 4가지 분석 유형별 소비자 반응을 Claude AI로 시뮬레이션합니다.

## 실행 방법

### 1. 환경 변수 설정

`.env.local` 파일에 Anthropic API 키 입력:
\`\`\`
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_BASE_URL=http://localhost:3000
\`\`\`

### 2. 페르소나 데이터 다운로드 (최초 1회)

\`\`\`bash
pip install datasets pandas
python scripts/download_personas.py
\`\`\`

### 3. 앱 실행

\`\`\`bash
npm install
npm run dev
# → http://localhost:3000
\`\`\`

## 분석 유형

| 유형 | 설명 |
|------|------|
| 카드 신상품 | 발급 의향 및 혜택 매력도 |
| 이벤트·프로모션 | 참여 의향 및 매력도 |
| 광고 시안 | 공감도 및 행동 유발 가능성 |
| 앱 UX 검증 | 단계별 이탈율 및 UX 문제점 |

## 세그먼트

2030_직장인 / 4050_맞벌이 / 60대_시니어 / MZ_프리랜서 / 2030_1인가구 / 고소득_전문직
```

- [ ] **Step 2: 커밋**

```bash
git add README.md
git commit -m "docs: add README with setup instructions"
```

---

## Task 16: 전체 통합 확인

- [ ] **Step 1: 테스트 전체 실행**

```bash
npx jest --passWithNoTests
```
Expected: PASS

- [ ] **Step 2: 타입 체크**

```bash
npx tsc --noEmit
```
Expected: 오류 없음

- [ ] **Step 3: 빌드 확인**

```bash
npm run build
```
Expected: ✓ 빌드 성공

- [ ] **Step 4: E2E 시나리오 수동 확인**

1. `http://localhost:3000` → 4개 유형 카드 확인
2. "카드 신상품" 클릭 → 폼 진입
3. 카드명/혜택 입력 + 세그먼트 2개 선택 + 분석 시작
4. 결과 페이지: 요약 바 + 세그먼트 카드 2개 확인
5. "앱 UX 검증" → 단계 입력 → 분석 → UX 히트맵 확인
6. 홈으로 돌아와 히스토리에 2건 표시 확인

- [ ] **Step 5: 최종 커밋**

```bash
git add -A
git commit -m "chore: final integration verification"
```
