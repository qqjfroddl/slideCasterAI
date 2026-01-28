import React, { useState } from 'react';
import { Audience, ScriptLength, Slide, Voice, Speed, SubtitleStyle } from '../types';
import { hexToRgba } from '../utils/styleUtils';

interface ScriptConfigProps {
  slides: Slide[];
  onNext: (audience: Audience, length: ScriptLength, voice: Voice, speed: Speed, subtitleStyle: SubtitleStyle) => void;
  onBack: () => void;
}

const ScriptConfig: React.FC<ScriptConfigProps> = ({ slides, onNext, onBack }) => {
  const [selectedAudience, setSelectedAudience] = useState<Audience>(Audience.University);
  const [selectedLength, setSelectedLength] = useState<ScriptLength>(ScriptLength.Medium);
  const [selectedVoice, setSelectedVoice] = useState<Voice>('Kore');
  const [selectedSpeed, setSelectedSpeed] = useState<Speed>(Speed.Normal);
  
  // Subtitle Style State
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>({
    fontFamily: 'Inter, sans-serif',
    fontSize: 40,
    textColor: '#ffffff',
    backgroundColor: '#000000',
    backgroundOpacity: 0.7,
  });

  // Use the 3rd slide or the 1st if not available as preview
  const previewSlide = slides[2] || slides[0];

  const isDirectInput = selectedAudience === Audience.Direct;

  const voices: { val: Voice; label: string; desc: string }[] = [
    { val: 'Kore', label: 'Kore (여성)', desc: '차분하고 부드러운 톤' },
    { val: 'Puck', label: 'Puck (남성)', desc: '안정적이고 신뢰감 있는 톤' },
    { val: 'Charon', label: 'Charon (남성)', desc: '깊고 권위 있는 톤' },
    { val: 'Fenrir', label: 'Fenrir (남성)', desc: '에너지 넘치고 강한 톤' },
    { val: 'Zephyr', label: 'Zephyr (여성)', desc: '밝고 명확한 톤' },
  ];

  const fonts = [
      { name: '기본 고딕 (Sans)', value: 'Inter, sans-serif' },
      { name: '명조 (Serif)', value: 'Georgia, serif' },
      { name: '고정폭 (Monospace)', value: '"Courier New", monospace' },
  ];

  return (
    <div className="flex flex-1 flex-col lg:flex-row h-full overflow-hidden">
        
        {/* Left: Preview Context */}
        <div className="hidden lg:flex w-5/12 bg-slate-50 dark:bg-[#101922] border-r border-slate-200 dark:border-slate-800 p-8 flex-col justify-center items-center">
            <div className="w-full max-w-md flex flex-col gap-6">
                <div className="bg-white dark:bg-[#1c2127] border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-lg text-slate-900 dark:text-white">자막 미리보기</h3>
                        <span className="text-xs font-medium px-2 py-1 rounded bg-primary/10 text-primary">Preview</span>
                    </div>
                    {/* Preview Container */}
                    <div className="relative w-full aspect-video bg-slate-100 dark:bg-black/40 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                        {previewSlide && <img src={previewSlide.imageUrl} className="w-full h-full object-cover" alt="미리보기" />}
                        
                        {/* Subtitle Overlay Preview */}
                        <div className="absolute inset-0 flex items-end justify-center pb-8 px-4 pointer-events-none">
                            <div 
                                style={{
                                    fontFamily: subtitleStyle.fontFamily,
                                    fontSize: `${subtitleStyle.fontSize * 0.6}px`, // Scale down for preview box
                                    color: subtitleStyle.textColor,
                                    backgroundColor: hexToRgba(subtitleStyle.backgroundColor, subtitleStyle.backgroundOpacity),
                                }}
                                className="px-4 py-2 rounded text-center max-w-[90%] transition-all duration-200"
                            >
                                자막 스타일이 여기에 표시됩니다.
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                        <p>슬라이드 위에 자막이 어떻게 보일지 확인하세요.</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Right: Config Form */}
        <div className="flex-1 flex flex-col overflow-y-auto">
             <div className="max-w-3xl w-full mx-auto p-6 md:p-12 flex flex-col gap-8">
                
                <div className="mb-2">
                    <p className="text-primary font-semibold text-sm tracking-wide uppercase mb-2">2단계 / 4단계</p>
                    <h1 className="text-3xl font-bold tracking-tight mb-2 text-slate-900 dark:text-white">AI 페르소나 및 스타일</h1>
                    <p className="text-lg text-slate-500 dark:text-slate-400">내레이션과 자막 스타일을 설정하세요.</p>
                </div>

                {/* Audience Selection */}
                <div className="space-y-4">
                     <div className="flex items-center gap-2 mb-2">
                        <span className="material-symbols-outlined text-primary">groups</span>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">타겟 청중</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { val: Audience.Elementary, icon: 'child_care', color: 'text-blue-500 bg-blue-100 dark:bg-blue-900/20', desc: '쉬운 단어와 친근한 말투.' },
                            { val: Audience.HighSchool, icon: 'backpack', color: 'text-green-500 bg-green-100 dark:bg-green-900/20', desc: '교육적이고 체계적인 설명.' },
                            { val: Audience.University, icon: 'school', color: 'text-purple-500 bg-purple-100 dark:bg-purple-900/20', desc: '학문적이고 상세한 개념 설명.' },
                            { val: Audience.Expert, icon: 'science', color: 'text-orange-500 bg-orange-100 dark:bg-orange-900/20', desc: '전문 용어 사용, 간결한 전달.' },
                            { val: Audience.Senior, icon: 'elderly', color: 'text-amber-500 bg-amber-100 dark:bg-amber-900/20', desc: '배려하는 말투와 쉬운 비유 활용.' },
                            { val: Audience.Direct, icon: 'edit_note', color: 'text-slate-500 bg-slate-100 dark:bg-slate-800', desc: 'AI 생성 없이 직접 대본을 작성합니다.' }
                        ].map((opt) => (
                             <label key={opt.val} className="cursor-pointer group relative">
                                <input 
                                    type="radio" 
                                    name="audience" 
                                    className="peer sr-only" 
                                    checked={selectedAudience === opt.val}
                                    onChange={() => setSelectedAudience(opt.val)}
                                />
                                <div className="h-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1c2127] hover:border-primary/50 transition-all peer-checked:border-primary peer-checked:bg-primary/5 dark:peer-checked:bg-primary/10 peer-checked:ring-1 peer-checked:ring-primary">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className={`p-2 rounded-lg ${opt.color}`}>
                                            <span className="material-symbols-outlined">{opt.icon}</span>
                                        </div>
                                        <span className="material-symbols-outlined text-primary opacity-0 peer-checked:opacity-100 transition-opacity">check_circle</span>
                                    </div>
                                    <h4 className="font-semibold text-base mb-1 text-slate-900 dark:text-white">{opt.val}</h4>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{opt.desc}</p>
                                </div>
                             </label>
                        ))}
                    </div>
                </div>

                {/* Length Selection - Hidden if Direct Input is selected */}
                {!isDirectInput && (
                    <div className="space-y-4 animate-fade-in-up">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="material-symbols-outlined text-primary">timer</span>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">대본 길이</h3>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            {[
                                { val: ScriptLength.Short, icon: 'hourglass_top', title: '짧게', time: '~10초/장' },
                                { val: ScriptLength.Medium, icon: 'hourglass_bottom', title: '보통', time: '~1분/장' },
                                { val: ScriptLength.Long, icon: 'history', title: '길게', time: '~2분/장' }
                            ].map((opt) => (
                                <label key={opt.val} className="cursor-pointer group relative">
                                    <input 
                                        type="radio" 
                                        name="length" 
                                        className="peer sr-only"
                                        checked={selectedLength === opt.val}
                                        onChange={() => setSelectedLength(opt.val)}
                                    />
                                    <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1c2127] hover:bg-slate-50 dark:hover:bg-[#283039] transition-all peer-checked:border-primary peer-checked:bg-primary/5 dark:peer-checked:bg-primary/10 peer-checked:ring-1 peer-checked:ring-primary">
                                        <span className="material-symbols-outlined mb-2 text-slate-400 peer-checked:text-primary">{opt.icon}</span>
                                        <div className="text-center">
                                            <span className="block font-medium mb-0.5 text-slate-900 dark:text-white">{opt.title}</span>
                                            <span className="block text-xs text-slate-500 dark:text-slate-400">{opt.time}</span>
                                        </div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                {/* Audio & Subtitle Settings */}
                <div className="space-y-8 pt-4 border-t border-slate-200 dark:border-slate-800 animate-fade-in-up">
                    
                    {/* Voice Settings */}
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-primary">graphic_eq</span>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">음성 설정</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-3">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">목소리 선택</label>
                                <div className="relative">
                                    <select 
                                        value={selectedVoice}
                                        onChange={(e) => setSelectedVoice(e.target.value as Voice)}
                                        className="w-full p-3 pl-10 bg-white dark:bg-[#1c2127] border border-slate-200 dark:border-slate-700 rounded-lg appearance-none outline-none focus:ring-2 focus:ring-primary text-slate-900 dark:text-white cursor-pointer"
                                    >
                                        {voices.map(v => (
                                            <option key={v.val} value={v.val}>{v.label} - {v.desc}</option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">record_voice_over</span>
                                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">expand_more</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">말하기 속도</label>
                                <div className="flex p-1 bg-slate-100 dark:bg-[#1c2127] rounded-lg border border-slate-200 dark:border-slate-800">
                                    {[
                                        { val: Speed.Slow, label: '느리게' },
                                        { val: Speed.Normal, label: '보통' },
                                        { val: Speed.Fast, label: '빠르게' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.val}
                                            onClick={() => setSelectedSpeed(opt.val)}
                                            className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                                                selectedSpeed === opt.val 
                                                    ? 'bg-white dark:bg-[#283039] text-primary shadow-sm' 
                                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Subtitle Settings */}
                    <div>
                        <div className="flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-primary">subtitles</span>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">자막 스타일 설정</h3>
                        </div>

                        <div className="bg-slate-50 dark:bg-[#1c2127] p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-6">
                            {/* Row 1: Font & Size */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">글꼴</label>
                                    <select 
                                        value={subtitleStyle.fontFamily}
                                        onChange={(e) => setSubtitleStyle({ ...subtitleStyle, fontFamily: e.target.value })}
                                        className="w-full p-2.5 bg-white dark:bg-[#283039] border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary outline-none"
                                    >
                                        {fonts.map(f => <option key={f.value} value={f.value}>{f.name}</option>)}
                                    </select>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex justify-between">
                                        <span>글자 크기 (1080p 기준)</span>
                                        <span className="text-slate-900 dark:text-white">{subtitleStyle.fontSize}px</span>
                                    </label>
                                    <input 
                                        type="range" 
                                        min="24" max="80" step="4" 
                                        value={subtitleStyle.fontSize}
                                        onChange={(e) => setSubtitleStyle({ ...subtitleStyle, fontSize: parseInt(e.target.value) })}
                                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                    <div className="flex justify-between text-[10px] text-slate-400">
                                        <span>작게 (24px)</span>
                                        <span>크게 (80px)</span>
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: Colors & Opacity */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">글자 색상</label>
                                    <div className="flex items-center gap-3">
                                        <input 
                                            type="color" 
                                            value={subtitleStyle.textColor}
                                            onChange={(e) => setSubtitleStyle({ ...subtitleStyle, textColor: e.target.value })}
                                            className="h-10 w-16 p-1 bg-white dark:bg-[#283039] border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                                        />
                                        <span className="text-sm font-mono text-slate-500 dark:text-slate-400">{subtitleStyle.textColor}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">배경 색상</label>
                                    <div className="flex items-center gap-3">
                                        <input 
                                            type="color" 
                                            value={subtitleStyle.backgroundColor}
                                            onChange={(e) => setSubtitleStyle({ ...subtitleStyle, backgroundColor: e.target.value })}
                                            className="h-10 w-16 p-1 bg-white dark:bg-[#283039] border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                                        />
                                        <span className="text-sm font-mono text-slate-500 dark:text-slate-400">{subtitleStyle.backgroundColor}</span>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase flex justify-between">
                                        <span>배경 투명도</span>
                                        <span className="text-slate-900 dark:text-white">{Math.round(subtitleStyle.backgroundOpacity * 100)}%</span>
                                    </label>
                                    <input 
                                        type="range" 
                                        min="0" max="1" step="0.1"
                                        value={subtitleStyle.backgroundOpacity}
                                        onChange={(e) => setSubtitleStyle({ ...subtitleStyle, backgroundOpacity: parseFloat(e.target.value) })}
                                        className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Actions */}
                <div className="mt-8 pt-6 flex items-center justify-end gap-4 border-t border-slate-200 dark:border-slate-800">
                    <button onClick={onBack} className="px-6 py-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-dark-hover transition-colors">
                        이전
                    </button>
                    <button 
                        onClick={() => onNext(selectedAudience, selectedLength, selectedVoice, selectedSpeed, subtitleStyle)}
                        className="flex items-center gap-2 px-8 py-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02]"
                    >
                        {isDirectInput ? (
                            <>
                                <span className="material-symbols-outlined text-[20px]">edit_note</span>
                                직접 작성하기
                            </>
                        ) : (
                            <>
                                <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                                대본 생성하기
                            </>
                        )}
                    </button>
                </div>

             </div>
        </div>
    </div>
  );
};

export default ScriptConfig;