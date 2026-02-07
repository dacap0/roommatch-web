'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Check } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { KOREA_REGIONS } from './regions';

export const dynamic = 'force-dynamic'; // 이 한 줄을 추가하세요!

export default function Onboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditMode = searchParams.get('mode') === 'edit';

  // Form State
  const [selectedDo, setSelectedDo] = useState('');
  const [selectedSi, setSelectedSi] = useState('');
  const [selectedGu, setSelectedGu] = useState('');
  const [selectedDong, setSelectedDong] = useState('');
  
  // Lock State (Auto-filled fields)
  const [siLocked, setSiLocked] = useState(false);
  const [guLocked, setGuLocked] = useState(false);
  
  const [roomCount, setRoomCount] = useState<'2room' | '3room+'>('2room');
  const [deposit, setDeposit] = useState(500); // 0-1000
  const [rent, setRent] = useState(50); // 0-200
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState(''); // User input
  const [generatedCode, setGeneratedCode] = useState(''); // System generated
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [loading, setLoading] = useState(true);

  // Fetch existing data for Edit Mode
  useEffect(() => {
    const fetchProfile = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (profile && profile.preferences) {
          // Redirect to home if already reserved and not in edit mode
          if (!isEditMode && profile.reserved) {
            router.replace('/?reserved=true');
            return;
          }

          const prefs = profile.preferences;
          // Parse region string "Do Si Gu Dong"
          if (prefs.region) {
            const parts = prefs.region.split(' ');
            // Simple reconstruction - might need robustness if region names have spaces (rare in this dataset)
            // But our region data is Do/Si/Gu/Dong.
            // parts[0] = Do, parts[1] = Si, parts[2] = Gu, parts[3] = Dong
            // However, logic below handles setting them.
            // We need to trigger the cascade or set them manually.
            // Setting manually is safer to avoid async cascade issues.
            if (parts.length >= 4) {
              const [d, s, g, ...rest] = parts;
              const dong = rest.join(' '); // in case dong has spaces
              
              setSelectedDo(d);
              // Calculate locks for initial load
              const siData = KOREA_REGIONS[d];
              const siOpts = siData ? Object.keys(siData) : [];
              if (siOpts.length === 1) setSiLocked(true);

              setSelectedSi(s);
              const guData = KOREA_REGIONS[d]?.[s];
              const guOpts = guData ? Object.keys(guData) : [];
              if (guOpts.length === 1) setGuLocked(true);

              setSelectedGu(g);
              setSelectedDong(dong);
            }
          }
          if (prefs.roomCount) setRoomCount(prefs.roomCount);
          if (prefs.deposit) setDeposit(prefs.deposit);
          if (prefs.rent) setRent(prefs.rent);
        }
        if (profile && profile.phone) {
          setPhoneNumber(profile.phone);
        }
      }
      setLoading(false);
    };

    fetchProfile();
  }, []);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, '');
    if (value.length <= 11) {
      setPhoneNumber(value);
    }
  };

  const handleSendCode = async () => {
    if (phoneNumber.length < 10) {
      alert('휴대폰 번호를 올바르게 입력해주세요.');
      return;
    }
    
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedCode(code);

    try {
      // Use our CoolSMS API
      const res = await fetch('/api/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneNumber, code }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'SMS failed');
      }
      
      setStep('code');
      alert('인증번호가 발송되었습니다.');
    } catch (error: any) {
      console.error('Error sending code:', error);
      alert('인증번호 발송에 실패했습니다: ' + error.message);
    }
  };

  const handleVerifyCode = async () => {
    if (verificationCode !== generatedCode) {
      alert('인증번호가 올바르지 않습니다.');
      return;
    }

    await saveProfile();
  };

  const saveProfile = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('User not found');

      const profileData = {
        id: user.id,
        phone: phoneNumber,
        reserved: true,
        preferences: {
          region: `${selectedDo} ${selectedSi} ${selectedGu} ${selectedDong}`,
          roomCount,
          deposit,
          rent
        }
      };

      // Upsert into profiles table
      const { error } = await supabase
        .from('profiles')
        .upsert(profileData);

      if (error) throw error;

      // Also update metadata for redundancy/session speed (optional but good for hybrid)
      await supabase.auth.updateUser({
        data: { reserved: true }
      });

      alert(isEditMode ? '정보가 수정되었습니다!' : '인증이 완료되었습니다!');
      router.push('/'); 
      router.refresh();
    } catch (error: any) {
      console.error('Error saving profile:', error);
      alert('저장 중 오류가 발생했습니다: ' + error.message);
    }
  };

  // Skip SMS if editing and phone number hasn't changed?
  // User asked for "Modify account info".
  // If they just change region, forcing SMS again is annoying.
  // But for security, maybe keep it? Or check if phone changed.
  // Implementation: If isEditMode, show "Save" button directly if phone is same?
  // For now, let's keep it simple: "Update" button opens modal, modal requires SMS again?
  // Or, "Save" button updates directly if not changing phone.
  // Let's modify the "Submit" flow.

  const handleSubmit = () => {
    if (isEditMode) {
      saveProfile();
    } else {
      setIsModalOpen(true);
    }
  };


  // Location Handlers
  const handleDoSelect = (val: string) => {
    setSelectedDo(val);
    setSiLocked(false);
    setGuLocked(false);
    
    // Auto-select Si if only 1 option exists
    const siData = KOREA_REGIONS[val];
    const siOptions = siData ? Object.keys(siData) : [];
    
    if (siOptions.length === 1) {
      const autoSi = siOptions[0];
      setSelectedSi(autoSi);
      setSiLocked(true); // LOCK
      
      // Chain: Auto-select Gu if only 1 option exists
      const guData = siData[autoSi];
      const guOptions = guData ? Object.keys(guData) : [];
      if (guOptions.length === 1) {
        setSelectedGu(guOptions[0]);
        setGuLocked(true); // LOCK
      } else {
        setSelectedGu('');
      }
    } else {
      setSelectedSi('');
      setSelectedGu('');
    }
    setSelectedDong('');
  };

  const handleSiSelect = (val: string) => {
    setSelectedSi(val);
    setGuLocked(false);
    
    const guData = KOREA_REGIONS[selectedDo]?.[val];
    const guOptions = guData ? Object.keys(guData) : [];
    
    if (guOptions.length === 1) {
      setSelectedGu(guOptions[0]);
      setGuLocked(true); // LOCK
    } else {
      setSelectedGu('');
    }
    setSelectedDong('');
  };

  const handleGuSelect = (val: string) => {
    setSelectedGu(val); setSelectedDong('');
  };
  const handleDongSelect = (val: string) => {
    setSelectedDong(val);
  };

  const isFormComplete = selectedDo && selectedSi && selectedGu && selectedDong;

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl p-8 md:p-12">
        
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-slate-900 mb-3">{isEditMode ? '정보 수정하기' : '맞춤형 집 찾기'}</h1>
          <p className="text-slate-500">원하시는 조건을 입력하면 딱 맞는 집을 찾아드려요.</p>
        </div>

        <div className="space-y-10">
          
          {/* 1. Location Selector */}
          <section>
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm">1</span>
              희망 지역
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {/* Do Selector */}
              <div className="relative">
                <select 
                  value={selectedDo}
                  onChange={(e) => handleDoSelect(e.target.value)}
                  className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 py-3 px-4 pr-8 rounded-xl leading-tight focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors"
                >
                  <option value="">시/도 선택</option>
                  {Object.keys(KOREA_REGIONS).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                  <ChevronDown size={16} />
                </div>
              </div>

              {/* Si Selector */}
              <div className="relative">
                <select 
                  value={selectedSi}
                  onChange={(e) => handleSiSelect(e.target.value)}
                  disabled={!selectedDo || siLocked}
                  className={`w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 py-3 px-4 pr-8 rounded-xl leading-tight focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors ${(!selectedDo || siLocked) && 'bg-slate-100 text-slate-500'}`}
                >
                  <option value="">시/군/구 선택</option>
                  {selectedDo && Object.keys(KOREA_REGIONS[selectedDo]).map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                  <ChevronDown size={16} />
                </div>
              </div>

              {/* Gu Selector */}
              <div className="relative">
                <select 
                  value={selectedGu}
                  onChange={(e) => handleGuSelect(e.target.value)}
                  disabled={!selectedSi || guLocked}
                  className={`w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 py-3 px-4 pr-8 rounded-xl leading-tight focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors ${(!selectedSi || guLocked) && 'bg-slate-100 text-slate-500'}`}
                >
                  <option value="">읍/면/동 선택</option>
                  {selectedSi && Object.keys(KOREA_REGIONS[selectedDo][selectedSi]).map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                  <ChevronDown size={16} />
                </div>
              </div>

              {/* Dong Selector */}
              <div className="relative">
                <select 
                  value={selectedDong}
                  onChange={(e) => handleDongSelect(e.target.value)}
                  disabled={!selectedGu}
                  className={`w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 py-3 px-4 pr-8 rounded-xl leading-tight focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors ${!selectedGu && 'opacity-50 cursor-not-allowed'}`}
                >
                  <option value="">상세 지역 선택</option>
                  {selectedGu && <option value="상관없음">-상관 없음-</option>}
                  {selectedGu && KOREA_REGIONS[selectedDo][selectedSi][selectedGu].map(dong => (
                    <option key={dong} value={dong}>{dong}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Room Count */}
          <section>
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm">2</span>
              방 개수
            </h2>
            <div className="flex gap-4">
              <button
                onClick={() => setRoomCount('2room')}
                className={`flex-1 py-4 rounded-xl border-2 font-bold transition-all ${roomCount === '2room' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}
              >
                투룸 (2개)
              </button>
              <button
                onClick={() => setRoomCount('3room+')}
                className={`flex-1 py-4 rounded-xl border-2 font-bold transition-all ${roomCount === '3room+' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}
              >
                쓰리룸 이상 (3개+)
              </button>
            </div>
          </section>

          {/* 3. Deposit */}
          <section>
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm">3</span>
              보증금
              <span className="ml-auto text-indigo-600 text-xl">
                {deposit === 0 ? '보증금 없음' : deposit === 1000 ? '1,000만원' : `${deposit}만원`}
              </span>
            </h2>
            <div className="px-2">
              <input
                type="range"
                min="0"
                max="1000"
                step="50"
                value={deposit}
                onChange={(e) => setDeposit(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="relative h-6 text-xs text-slate-400 mt-2 font-medium">
                <span className="absolute left-0">0원</span>
                <span className="absolute left-1/2 -translate-x-1/2">500만원</span>
                <span className="absolute right-0">1,000만원</span>
              </div>
            </div>
          </section>

          {/* 4. Monthly Rent */}
          <section>
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm">4</span>
              월세
              <span className="ml-auto text-indigo-600 text-xl">
                {rent === 0 ? '전세' : rent === 200 ? '200만원' : `${rent}만원`}
              </span>
            </h2>
            <div className="px-2">
              <input
                type="range"
                min="0"
                max="200"
                step="10"
                value={rent}
                onChange={(e) => setRent(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="relative h-6 text-xs text-slate-400 mt-2 font-medium">
                <span className="absolute left-0">0원</span>
                <span className="absolute left-1/2 -translate-x-1/2">100만원</span>
                <span className="absolute right-0">200만원</span>
              </div>
            </div>
          </section>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={!isFormComplete}
            className={`w-full py-5 rounded-2xl text-lg font-bold shadow-xl transition-all ${
              isFormComplete 
                ? 'bg-indigo-600 text-white hover:bg-indigo-700 transform hover:-translate-y-1' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isEditMode ? '수정 완료' : '알림 받기'}
          </button>

        </div>
      </div>

      {/* Phone Auth Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
            
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check size={32} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">{isEditMode ? '정보 저장' : '휴대폰 인증'}</h3>
              <p className="text-slate-500">
                {isEditMode ? '변경된 정보를 저장하시겠습니까?' : <>입력하신 정보로 맞춤 매물을 찾으면<br/>가장 먼저 알림을 보내드릴게요.</>}
              </p>
            </div>

            {step === 'phone' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">휴대폰 번호</label>
                  <input 
                    type="tel" 
                    placeholder="01012345678" 
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    autoComplete="tel"
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                  />
                </div>
                <button 
                  onClick={handleSendCode}
                  className="w-full bg-indigo-600 text-white font-bold py-3.5 rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  {isEditMode ? '인증하고 저장하기' : '인증번호 전송'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">인증번호</label>
                  <input 
                    type="text" 
                    placeholder="123456" 
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all tracking-widest text-center text-lg"
                  />
                </div>
                <button 
                  onClick={handleVerifyCode}
                  className="w-full bg-indigo-600 text-white font-bold py-3.5 rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  인증 완료
                </button>
                <button 
                  onClick={() => setStep('phone')}
                  className="w-full text-slate-500 text-sm hover:text-indigo-600"
                >
                  번호 다시 입력하기
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
