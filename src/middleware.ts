import { NextRequest, NextResponse } from 'next/server'

// 전체 앱(페이지 + API)을 Basic Auth로 보호한다.
// BASIC_AUTH_PASSWORD가 설정되지 않으면 접근을 전부 차단(fail closed)하여
// 환경변수 없이 배포됐을 때 API 크레딧이 무단 사용되는 것을 막는다.
export function middleware(req: NextRequest) {
  const expectedUser = process.env.BASIC_AUTH_USER ?? 'admin'
  const expectedPassword = process.env.BASIC_AUTH_PASSWORD

  if (!expectedPassword) {
    return new NextResponse(
      'BASIC_AUTH_PASSWORD 환경변수를 설정해야 접근할 수 있습니다',
      { status: 401 }
    )
  }

  const auth = req.headers.get('authorization')
  if (auth?.startsWith('Basic ')) {
    const decoded = atob(auth.slice(6))
    const sep = decoded.indexOf(':')
    const user = decoded.slice(0, sep)
    const password = decoded.slice(sep + 1)
    if (user === expectedUser && password === expectedPassword) {
      return NextResponse.next()
    }
  }

  return new NextResponse('인증이 필요합니다', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="hana-card-ai"' },
  })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
