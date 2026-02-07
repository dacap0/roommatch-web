import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  
  // ✅ ngrok 등 다양한 환경에서 origin이 꼬이지 않도록 처리
  const origin = requestUrl.origin
  const next = requestUrl.searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    
    // 1. 코드를 세션으로 교환 (여기서 세션이 생성됨)
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // ✅ [해결 포인트] getUser() 대신 방금 생성된 세션에서 유저 정보를 바로 가져옵니다.
      // 이렇게 하면 타이밍 이슈로 인한 '로그인 풀림' 현상을 막을 수 있습니다.
      const user = data.session?.user

      if (user) {
        // --- 기존 시스템 로직 유지 (reserved 체크) ---
        
        // 1. 메타데이터 체크 (빠름)
        if (user.user_metadata?.reserved === true) {
             return NextResponse.redirect(`${origin}/?reserved=true`)
        }

        // 2. DB 체크 (확실함)
        const { data: profile } = await supabase
          .from('profiles')
          .select('reserved')
          .eq('id', user.id)
          .single()
        
        if (profile?.reserved) {
            return NextResponse.redirect(`${origin}/?reserved=true`)
        }
        // --- 기존 시스템 로직 끝 ---
      }

      // 모든 체크 통과 시 가려던 페이지로 이동
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // ❌ 인증 실패 시 사용자님이 말씀하신 에러 페이지로 리다이렉트
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}