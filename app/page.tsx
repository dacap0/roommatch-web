'use client';

import { Shield, Sparkles, MessageCircle, Check, LogOut, Edit3 } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reservedParam = searchParams.get('reserved') === 'true';

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReserved, setIsReserved] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        setUser(session.user);
        
        // 1. Check metadata first (fastest)
        let reserved = session.user.user_metadata?.reserved === true;

        // 2. Double check DB profiles table (source of truth)
        if (!reserved) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('reserved')
                .eq('id', session.user.id)
                .single();
            
            if (profile?.reserved) reserved = true;
        }

        setIsReserved(reserved || reservedParam);
      }
      setLoading(false);
    };

    checkUser();
  }, [reservedParam]);

  const handleLogin = async (provider: 'google' | 'kakao' | 'naver') => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: provider as any,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      console.error('Login failed:', error.message);
      alert('로그인에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setIsReserved(false);
    router.refresh();
  };

  const handleReserveClick = () => {
    if (user) {
      if (isReserved) {
        document.getElementById('reservation')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        router.push('/onboarding');
      }
    } else {
      document.getElementById('reservation')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleEditClick = () => {
      router.push('/onboarding?mode=edit');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Navbar */}
      <header className="w-full py-4 px-6 md:px-12 flex justify-between items-center bg-white border-b border-slate-100 sticky top-0 z-50">
        <div className="text-2xl font-bold text-indigo-600 tracking-tighter">RoomMatch</div>
        <nav className="flex items-center gap-4">
          <button onClick={handleReserveClick} className="text-slate-600 hover:text-indigo-600 transition-colors font-medium text-sm">
            사전예약
          </button>
          {user && (
            <button 
              onClick={handleLogout}
              className="text-slate-400 hover:text-slate-600 transition-colors flex items-center gap-1 text-sm"
            >
              <LogOut size={16} /> 로그아웃
            </button>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <main className="flex-grow">
        <section className="py-20 px-6 md:px-12 text-center max-w-4xl mx-auto">
          <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold">
            🚀 서비스 오픈 예정! 사전 예약 진행 중
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6 text-slate-900">
            나와 <span className="text-indigo-600">딱 맞는 룸메이트</span>를<br className="hidden md:block" /> 
            가장 안전하게 찾는 방법
          </h1>
          <p className="text-lg md:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            성향 분석 알고리즘으로 갈등 없는 룸메이트를 매칭해드립니다.<br />
            지금 사전 예약하고 출시 알림을 받아보세요.
          </p>
          <button 
            onClick={handleReserveClick}
            className="bg-indigo-600 text-white font-bold py-4 px-8 rounded-xl shadow-lg hover:bg-indigo-700 transition-all transform hover:-translate-y-1"
          >
            {isReserved ? '예약 확인하기' : '지금 예약하고 혜택받기'}
          </button>
        </section>

        {/* Feature Teasers */}
        <section className="py-12 px-6 bg-white">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="p-8 rounded-2xl bg-slate-50 hover:bg-indigo-50 transition-colors duration-300">
              <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mb-4 text-indigo-600">
                <Shield size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">철저한 신원 인증</h3>
              <p className="text-slate-600 leading-relaxed">
                학생증 및 재직증명서 인증을 통해 신원이 확실한 룸메이트만 만날 수 있습니다.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-50 hover:bg-purple-50 transition-colors duration-300">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4 text-purple-600">
                <Sparkles size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">AI 성향 매칭</h3>
              <p className="text-slate-600 leading-relaxed">
                생활 패턴, 수면 습관, 청소 스타일 등 20가지 항목을 분석해 최적의 상대를 추천합니다.
              </p>
            </div>
            <div className="p-8 rounded-2xl bg-slate-50 hover:bg-pink-50 transition-colors duration-300">
              <div className="w-12 h-12 bg-pink-100 rounded-xl flex items-center justify-center mb-4 text-pink-600">
                <MessageCircle size={24} />
              </div>
              <h3 className="text-xl font-bold mb-3">안전한 채팅</h3>
              <p className="text-slate-600 leading-relaxed">
                개인 연락처 노출 없이 앱 내에서 안전하게 대화하고 약속을 잡으세요.
              </p>
            </div>
          </div>
        </section>

        {/* Reservation / CTA Section */}
        <section id="reservation" className="py-24 px-6 md:px-12 bg-indigo-900 text-white text-center">
          <div className="max-w-xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">지금 사전 예약하고 가장 먼저 만나보세요</h2>
            <p className="text-indigo-200 mb-10 text-lg">
              사전 예약자에게는 매칭 우선권과 프리미엄 1개월 이용권을 드립니다.
            </p>

            <div className="bg-white/10 backdrop-blur-md p-8 rounded-3xl border border-white/10 shadow-2xl min-h-[300px] flex flex-col justify-center">
              {loading ? (
                 <div className="text-white/60">Loading...</div>
              ) : isReserved ? (
                <div className="py-8 animate-in fade-in zoom-in duration-500 relative">
                  <button 
                    onClick={handleEditClick}
                    className="absolute top-0 right-0 p-2 text-indigo-200 hover:text-white transition-colors flex items-center gap-1 text-xs bg-white/10 rounded-lg hover:bg-white/20"
                  >
                    <Edit3 size={14} /> 정보 수정
                  </button>
                  <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/30">
                    <Check size={40} className="text-white" strokeWidth={3} />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">사전 예약이 완료되었어요!</h3>
                  <p className="text-indigo-100 text-lg">
                    앱이 출시되면 가장 먼저 연락드릴게요.<br/>
                    조금만 기다려주세요 :)
                  </p>
                </div>
              ) : user ? (
                // Logged in but not reserved
                <div className="animate-in fade-in slide-in-from-bottom-4">
                   <h3 className="text-xl font-semibold mb-6">거의 다 왔어요!</h3>
                   <p className="text-indigo-200 mb-8">
                     나에게 딱 맞는 룸메이트를 찾기 위한<br/>
                     몇 가지 질문에 답변해주세요.
                   </p>
                   <button 
                      onClick={() => router.push('/onboarding')}
                      className="w-full bg-white text-indigo-600 font-bold py-4 rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
                    >
                      사전 예약 하러 가기 →
                    </button>
                </div>
              ) : (
                // Not logged in
                <>
                  <h3 className="text-xl font-semibold mb-6">3초 만에 알림 신청하기</h3>
                  
                  <div className="space-y-4">
                    {/* Google Login */}
                    <button 
                      onClick={() => handleLogin('google')}
                      className="w-full bg-white text-slate-700 font-medium py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-50 transition-all shadow-sm"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      구글로 3초 만에 시작
                    </button>

                    {/* Kakao Login Disabled */}
                    <button 
                      disabled
                      className="w-full bg-slate-100 text-slate-400 font-medium py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 cursor-not-allowed"
                    >
                      <svg className="w-5 h-5 grayscale opacity-50" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3C7.58 3 4 5.79 4 9.24c0 1.96 1.16 3.73 2.97 4.88l-.66 2.45c-.05.18.15.34.3.23l2.89-1.92c.81.11 1.65.17 2.5.17 4.42 0 8-2.79 8-6.24S16.42 3 12 3z"/>
                      </svg>
                      카카오 (준비중)
                    </button>
                  </div>
                  <p className="mt-4 text-xs text-indigo-200/60">
                    로그인 시 이용약관 및 개인정보처리방침에 동의하게 됩니다.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 text-center text-slate-400 text-sm">
        &copy; 2024 RoomMatch. All rights reserved.
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}
