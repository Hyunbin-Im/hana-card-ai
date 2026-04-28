# 하나카드 AI 소비자 반응조사 + UX 검증 시스템 — 설계 문서

**날짜:** 2026-04-28  
**기술 스택:** Next.js 14 + TailwindCSS + Claude API (Next.js API Routes)

---

## 1. 개요

NVIDIA Nemotron-Personas-Korea 데이터셋 기반으로 6개 페르소나 세그먼트의 소비자 반응을 시뮬레이션하고, 4가지 분석 유형(카드 신상품 / 이벤트·프로모션 / 광고 시안 / 앱 UX 검증)별 인사이트를 제공하는 풀스택 웹앱.

---

## 2. 프로젝트 구조

```
hana-card-ai/
├── src/
│   └── app/
│       ├── page.tsx                    # 메인: 4가지 분석 유형 카드
│       ├── analyze/
│       │   └── page.tsx                # 입력 폼 (type별 동적 필드)
│       ├── results/
│       │   └── page.tsx                # 결과 시각화
│       └── api/
│           ├── analyze/route.ts        # POST: Claude 호출 + 결과 저장
│           └── history/route.ts        # GET: 분석 히스토리 조회
├── data/
│   ├── personas.json                   # HuggingFace 다운로드 결과
│   └── results/                        # 분석 결과 JSON (타임스탬프 파일명)
├── scripts/
│   └── download_personas.py            # 데이터셋 다운로드 스크립트
├── .env.local                          # ANTHROPIC_API_KEY
└── README.md
```

---

## 3. 데이터 흐름

```
사용자 입력 (폼)
  → POST /api/analyze
    → personas.json에서 세그먼트별 샘플 추출
    → Claude API 호출 (type별 시스템 프롬프트)
    → data/results/{timestamp}.json 저장
  → /results?id={timestamp} 리다이렉트
```

---

## 4. 데이터셋

- **소스:** `nvidia/Nemotron-Personas-Korea` (HuggingFace)
- **다운로드:** `scripts/download_personas.py` 실행 → `data/personas.json` 생성
- **세그먼트 분류 (6종):**
  - `2030_직장인` / `4050_맞벌이` / `60대_시니어`
  - `MZ_프리랜서` / `2030_1인가구` / `고소득_전문직`
- 각 세그먼트 100개 샘플
- **분류 전략:** 스크립트 실행 시 컬럼 출력 후, 페르소나 텍스트에서 나이대·직업·라이프스타일 키워드 매칭으로 세그먼트 할당. 매칭 불가 시 `기타` 버킷으로 분류하고 나머지 세그먼트에 균등 보충.

---

## 5. 페이지 설계

### 5-1. 메인 페이지 (`/`)
- 4개 분석 유형 카드 (아이콘 + 제목 + 설명 + CTA 버튼)
- 최근 분석 히스토리 목록 (`GET /api/history`, 최대 10개)

### 5-2. 입력 폼 페이지 (`/analyze?type=card|event|ad|ux`)

**공통 필드:**
- 세그먼트 멀티 선택 (체크박스 그룹, 6개)
- 샘플 수 슬라이더 (5~30)

**type별 동적 필드:**

| type | 필드 |
|------|------|
| `card` | 카드명, 연회비, 주요 혜택 |
| `event` | 이벤트명, 기간, 혜택, 참여 조건 |
| `ad` | 캐치프레이즈, 주요 메시지, 광고 채널 |
| `ux` | 프로세스 단계 (textarea) + 화면 시안 이미지 업로드 (선택, base64 변환) |

### 5-3. 결과 페이지 (`/results?id={timestamp}`)

**상단 요약 바:**
- 전체 평균 반응율 / 추천 세그먼트 / 핵심 약점

**세그먼트 카드 그리드 (각 카드):**
- 반응율 게이지 바 (Tailwind 동적 width)
- 감성 아이콘 (positive / neutral / negative)
- 키워드 태그 (pill 형태)
- 페르소나 보이스 (인용구 스타일)
- 인사이트 텍스트

**UX 타입 추가 섹션:**
- 단계별 이탈율 히트맵 테이블
- UX 문제점 리스트
- 개선 권고사항

**하단:** 다시 분석하기 버튼

---

## 6. API 설계

### `POST /api/analyze`

**Request:**
```typescript
{
  type: "card" | "event" | "ad" | "ux"
  title: string
  content: string
  image_base64?: string        // UX 타입, 선택
  segments: string[]
  sample_size: number          // 5~30
}
```

**처리 순서:**
1. `personas.json`에서 세그먼트별 `sample_size`개 랜덤 추출
2. type별 시스템 프롬프트 선택
3. Claude `claude-sonnet-4-20250514` 호출 (`image_base64` 있으면 Vision)
4. JSON 파싱 → `data/results/{Date.now()}.json` 저장
5. 결과 반환

**Response:**
```typescript
{
  id: string                   // 타임스탬프
  type: string
  title: string
  createdAt: string
  segments: Array<{
    segment: string
    response_rate: number      // 0~100
    sentiment: "positive" | "neutral" | "negative"
    keywords: string[]
    voices: string[]           // 페르소나 반응 멘트 2~3개
    insight: string
    ux_issues?: string[]       // UX 타입만
    dropout_steps?: string[]   // UX 타입만
  }>
  overall_insight: string
  best_segment: string
  weak_points: string
}
```

### `GET /api/history`
- `data/results/` 디렉토리의 JSON 파일 목록 반환
- 최신순 정렬, 최대 20개
- 각 항목: `{ id, type, title, createdAt, best_segment, overall_insight }`

---

## 7. Claude API 프롬프트 설계

### type별 시스템 프롬프트 분기
- `card`: 신규 카드 발급 의향 및 혜택 매력도 분석
- `event`: 이벤트 참여 의향 및 프로모션 매력도 분석
- `ad`: 광고 메시지 공감도 및 행동 유발 가능성 분석
- `ux`: 앱 단계별 이탈 가능성, UX 문제점, 개선 권고 분석 (Vision 활용)

### 공통 규칙
- 응답은 JSON only, 한국어
- 각 세그먼트 페르소나 텍스트를 user 메시지에 포함
- `response_rate`는 0~100 정수
- `voices`는 해당 세그먼트 페르소나가 실제 할 법한 발화 2~3개

---

## 8. 환경 설정

**`.env.local`:**
```
ANTHROPIC_API_KEY=your_key_here
```

**실행 순서:**
```bash
# 1. 데이터셋 다운로드 (Python 필요)
pip install datasets pandas
python scripts/download_personas.py

# 2. 프론트엔드 실행
cd hana-card-ai
npm install
npm run dev
# → http://localhost:3000
```

---

## 9. 기술 결정 사항

| 항목 | 결정 | 이유 |
|------|------|------|
| 백엔드 | Next.js API Routes | FastAPI 제거, 단일 앱 |
| AI 응답 | 일괄 (비스트리밍) | 구현 단순화 |
| 저장소 | 서버 JSON 파일 | DB 불필요, 새로고침 후 유지 |
| 페르소나 | 실제 HuggingFace 다운로드 | 실제 데이터 기반 분석 |
| 모델 | claude-sonnet-4-20250514 | 최신 Sonnet, Vision 지원 |
