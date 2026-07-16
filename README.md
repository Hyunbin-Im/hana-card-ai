# 하나카드 AI 소비자 반응조사 + UX 검증 시스템

NVIDIA Nemotron-Personas-Korea 페르소나 기반으로 4가지 분석 유형별 소비자 반응을 Claude AI로 시뮬레이션합니다.

## 실행 방법

### 1. 환경 변수 설정

`.env.local` 파일에 Anthropic API 키와 접속 비밀번호 입력:
```
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_BASE_URL=http://localhost:3000
BASIC_AUTH_USER=admin          # 생략 시 admin
BASIC_AUTH_PASSWORD=원하는비밀번호  # 필수 — 미설정 시 모든 접근 차단
```

앱 전체가 Basic Auth로 보호됩니다. 브라우저 접속 시 위 계정/비밀번호를 입력해야 하며,
`BASIC_AUTH_PASSWORD` 없이 배포되면 API 크레딧 보호를 위해 접근이 전부 막힙니다(fail closed).

### 2. 페르소나 데이터 다운로드 (최초 1회)

```bash
pip install datasets pandas
python scripts/download_personas.py
```

### 3. 앱 실행

```bash
npm install
npm run dev
# → http://localhost:3000
```

## 분석 유형

| 유형 | 설명 |
|------|------|
| 💳 카드 신상품 | 발급 의향 및 혜택 매력도 분석 |
| 🎁 이벤트·프로모션 | 참여 의향 및 프로모션 매력도 분석 |
| 📢 광고 시안 | 광고 메시지 공감도 및 행동 유발 가능성 분석 |
| 📱 앱 UX 검증 | 단계별 이탈 가능성, UX 문제점, 개선 권고 분석 |

## 세그먼트

| 세그먼트 | 설명 |
|----------|------|
| 2030_직장인 | 20~30대 직장인 |
| 4050_맞벌이 | 40~50대 맞벌이 부부 |
| 60대_시니어 | 60대 이상 시니어 |
| MZ_프리랜서 | MZ세대 프리랜서·독립 창작자 |
| 2030_1인가구 | 20~30대 1인 가구 |
| 고소득_전문직 | 고소득 전문직 종사자 |

## 기술 스택

- Frontend: Next.js 14 + TailwindCSS
- AI: Claude API (claude-sonnet-4-6)
- Data: NVIDIA Nemotron-Personas-Korea (HuggingFace)
- Storage: 서버 로컬 JSON 파일
