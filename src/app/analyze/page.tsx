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
    return {
      type,
      title,
      content,
      segments: selectedSegments,
      sample_size: sampleSize,
      ...(type === 'ux' && imageBase64 ? { image_base64: imageBase64 } : {}),
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedSegments.length === 0) {
      setError('세그먼트를 하나 이상 선택하세요')
      return
    }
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
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
    </div>
  )
}

function TextArea({ label, value, onChange, placeholder, rows, required }: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  rows?: number
  required?: boolean
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows || 3}
        required={required}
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
