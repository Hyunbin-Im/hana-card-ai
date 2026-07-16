// 인메모리 슬라이딩 윈도우 rate limiter.
// 서버리스 환경에서는 인스턴스별로 카운트되므로 완전한 방어는 아니지만,
// 무인증 데모 앱에서 API 크레딧 소진 공격의 비용을 크게 높인다.
const WINDOW_MS = 60_000

const buckets = new Map<string, number[]>()

export function isRateLimited(key: string, maxRequestsPerMinute: number): boolean {
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter(t => now - t < WINDOW_MS)

  if (hits.length >= maxRequestsPerMinute) {
    buckets.set(key, hits)
    return true
  }

  hits.push(now)
  buckets.set(key, hits)
  return false
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}
