import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // Check if user is already reserved
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        // 1. Check metadata (fast)
        if (user.user_metadata?.reserved === true) {
             return NextResponse.redirect(`${origin}/?reserved=true`)
        }

        // 2. Check DB (reliable)
        const { data: profile } = await supabase
          .from('profiles')
          .select('reserved')
          .eq('id', user.id)
          .single()
        
        if (profile?.reserved) {
            // Update metadata for next time if needed, but mainly just redirect
            return NextResponse.redirect(`${origin}/?reserved=true`)
        }
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
