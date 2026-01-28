import React, { useState, useEffect } from 'react';
import { Slide, Audience, ScriptLength, Voice, Speed } from '../types';
import { generateScriptForSlide, rewriteScript, generateSpeech } from '../services/geminiService';
import { playAudioData } from '../utils/audioUtils';

interface ScriptEditorProps {
  slides: Slide[];
  audience: Audience;
  length: ScriptLength;
  voice: Voice;
  speed: Speed;
  onNext: () => void;
  onBack: () => void;
  updateSlideScript: (id: string, script: string) => void;
  updateSlideAudio: (id: string, audioData: string) => void;
}

const ScriptEditor: React.FC<ScriptEditorProps> = ({ slides, audience, length, voice, speed, onNext, onBack, updateSlideScript, updateSlideAudio }) => {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const activeSlide = slides[activeSlideIndex];
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  useEffect(() => {
    // Generate script if empty when slide becomes active
    const generate = async () => {
        // If script is undefined (first visit) or empty
        if (activeSlide && !activeSlide.script) {
            
            // If Direct Input mode is selected, skip AI generation
            if (audience === Audience.Direct) {
                return;
            }

            setIsGenerating(true);
            const script = await generateScriptForSlide(
                activeSlide.title || `슬라이드 ${activeSlide.pageNumber}`, 
                audience, 
                length, 
                undefined, 
                activeSlide.imageUrl
            );
            updateSlideScript(activeSlide.id, script);
            setIsGenerating(false);
        }
    }
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlideIndex]);

  const handleRewrite = async () => {
      if(!activeSlide.script) return;
      setIsRewriting(true);
      const newScript = await rewriteScript(activeSlide.script, "더 간결하고 흥미롭게 만들어주세요.");
      updateSlideScript(activeSlide.id, newScript);
      setIsRewriting(false);
  }

  const handlePreviewAudio = async () => {
    if (!activeSlide.script || isPlayingAudio || isGeneratingAudio) return;

    // IMPORTANT: In a real app, if voice/speed settings changed, we should probably regenerate audio.
    // For now, if audio exists, we just play it. 
    // To allow previewing new voice settings, we should probably clear audioData when settings change 
    // or add a "Force Regenerate" option. For this demo, we will regenerate if requested or missing.
    // But since the button says "Preview", user might expect to hear current settings. 
    // Let's assume user wants to hear current settings.
    
    // Simplification: We will ALWAYS regenerate for preview if user clicks button to ensure Voice/Speed settings are applied.
    // Wait, generating costs API calls. Let's stick to generating if missing, but we might need a way to clear.
    // Actually, let's just regenerate for the preview button to ensure they hear the selected voice.
    // To be efficient, we only regenerate if the existing audio doesn't match the intent... 
    // but we don't store metadata about which voice generated the audio.
    // Let's regenerate to be safe and responsive to config changes.
    
    // HOWEVER, to avoid excessive API usage, let's check if we have audioData first.
    // If the user wants to change voice, they go back to Config. 
    // So if they came from Config, they likely want new audio.
    // But we don't know if the existing audio is old or new.
    // Let's overwrite it for now to guarantee the voice selection is applied.
    
    setIsGeneratingAudio(true);
    try {
        const base64Audio = await generateSpeech(activeSlide.script, voice, speed);
        
        if (base64Audio) {
            updateSlideAudio(activeSlide.id, base64Audio);
            setIsGeneratingAudio(false);
            setIsPlayingAudio(true);
            const player = playAudioData(base64Audio);
            await player.promise;
            setIsPlayingAudio(false);
        } else {
            alert("오디오 생성 실패. API 키를 확인해주세요.");
            setIsGeneratingAudio(false);
        }
    } catch (error) {
        console.error(error);
        alert("오디오 미리보기 생성 중 오류가 발생했습니다.");
        setIsGeneratingAudio(false);
        setIsPlayingAudio(false);
    }
  };

  const isDirectInput = audience === Audience.Direct;

  return (
    <div className="flex flex-1 overflow-hidden h-full">
        {/* Sidebar: Thumbnails */}
        <aside className="w-24 md:w-56 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111418] flex flex-col shrink-0 overflow-y-auto">
             <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">슬라이드 ({slides.length})</span>
            </div>
            <div className="flex-1 p-3 space-y-3">
                {slides.map((slide, idx) => (
                    <button 
                        key={slide.id}
                        onClick={() => setActiveSlideIndex(idx)}
                        className={`group w-full flex flex-col gap-2 p-2 rounded-lg transition-colors text-left ${idx === activeSlideIndex ? 'bg-primary/10 dark:bg-primary/20 ring-1 ring-primary' : 'hover:bg-slate-100 dark:hover:bg-[#1c2127]'}`}
                    >
                        <div className={`relative w-full aspect-video bg-slate-200 dark:bg-[#283039] rounded overflow-hidden border ${idx === activeSlideIndex ? 'border-primary' : 'border-transparent'}`}>
                             <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
                             <span className={`absolute top-1 left-1 text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm ${idx === activeSlideIndex ? 'bg-primary text-white font-bold' : 'bg-black/50 text-white'}`}>
                                {slide.pageNumber}
                             </span>
                        </div>
                        <span className={`text-xs font-medium truncate px-1 ${idx === activeSlideIndex ? 'text-primary' : 'text-slate-500 dark:text-slate-400'}`}>
                            {slide.title || `슬라이드 ${slide.pageNumber}`}
                        </span>
                    </button>
                ))}
            </div>
        </aside>

        {/* Center: Slide Viewer */}
        <main className="flex-1 flex flex-col bg-slate-100 dark:bg-black/20 relative min-w-0">
             <div className="flex-1 flex items-center justify-center p-8 overflow-hidden">
                <div className="relative w-full max-w-4xl aspect-video bg-white dark:bg-[#111418] shadow-2xl rounded-lg overflow-hidden ring-1 ring-slate-200 dark:ring-slate-800">
                     <img src={activeSlide.imageUrl} alt="현재 슬라이드" className="w-full h-full object-contain bg-black" />
                </div>
             </div>
             
             {/* Bottom Nav */}
             <div className="h-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111418] flex items-center justify-between px-6 shrink-0">
                <button 
                    disabled={activeSlideIndex === 0}
                    onClick={() => setActiveSlideIndex(prev => prev - 1)}
                    className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors font-medium text-sm disabled:opacity-50"
                >
                    <span className="material-symbols-outlined">arrow_back</span>
                    이전
                </button>
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {activeSlideIndex + 1} / {slides.length}
                </div>
                <button 
                    disabled={activeSlideIndex === slides.length - 1}
                    onClick={() => setActiveSlideIndex(prev => prev + 1)}
                    className="flex items-center gap-2 text-slate-900 dark:text-white hover:text-primary transition-colors font-bold text-sm disabled:opacity-50"
                >
                    다음
                    <span className="material-symbols-outlined">arrow_forward</span>
                </button>
            </div>
        </main>

        {/* Right: Script Editor */}
        <aside className="w-full md:w-[400px] bg-white dark:bg-[#1a242f] border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 shadow-xl">
             <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1a242f] z-10">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">내레이션 대본</h3>
                    <div className="flex items-center gap-2">
                        {isGenerating || isRewriting ? (
                             <span className="text-xs font-medium text-primary animate-pulse">AI 작업 중...</span>
                        ) : (
                            <>
                                <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">저장됨</span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Toolbar */}
             <div className="px-4 py-2 bg-slate-50 dark:bg-[#111418] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                    <button className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-[#283039] text-slate-500 dark:text-slate-400 transition-colors" title="Bold"><span className="material-symbols-outlined text-[18px]">format_bold</span></button>
                    <button className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-[#283039] text-slate-500 dark:text-slate-400 transition-colors" title="Italic"><span className="material-symbols-outlined text-[18px]">format_italic</span></button>
                </div>
                
                <button 
                    onClick={handleRewrite}
                    disabled={isRewriting || isGenerating || !activeSlide.script}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded text-xs font-semibold transition-colors disabled:opacity-50"
                >
                    <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                    다시 쓰기
                </button>
            </div>

            {/* Editor */}
            <div className="flex-1 relative bg-white dark:bg-[#1a242f]">
                {isGenerating ? (
                    <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-slate-400">
                        <div className="flex flex-col items-center gap-3">
                            <span className="material-symbols-outlined animate-spin text-3xl">sync</span>
                            <p>시각적 분석을 바탕으로 대본 생성 중...</p>
                        </div>
                    </div>
                ) : (
                     <textarea 
                        className="w-full h-full p-6 bg-transparent border-0 resize-none focus:ring-0 text-base leading-relaxed text-slate-900 dark:text-gray-100 placeholder:text-gray-400 font-sans selection:bg-primary/30 outline-none" 
                        placeholder={isDirectInput ? "여기에 내레이션 대본을 직접 입력하세요..." : "대본이 여기에 표시됩니다..."}
                        spellCheck="false"
                        value={activeSlide.script || ''}
                        onChange={(e) => updateSlideScript(activeSlide.id, e.target.value)}
                        autoFocus={isDirectInput && !activeSlide.script}
                    />
                )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#111418] border-t border-slate-200 dark:border-slate-800">
                 <div className="flex gap-3 pt-2">
                    <button 
                        onClick={handlePreviewAudio}
                        disabled={isGeneratingAudio || isPlayingAudio || !activeSlide.script}
                        className={`flex-1 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-[#283039] text-slate-900 dark:text-white text-sm font-semibold hover:bg-slate-100 dark:hover:bg-[#343e4a] transition-colors flex items-center justify-center gap-2 disabled:opacity-50`}
                    >
                        {isGeneratingAudio ? (
                            <>
                                <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                                생성 중...
                            </>
                        ) : isPlayingAudio ? (
                            <>
                                <span className="material-symbols-outlined animate-pulse text-[18px]">graphic_eq</span>
                                재생 중...
                            </>
                        ) : (
                            <>
                                <span className="material-symbols-outlined text-[18px]">volume_up</span>
                                오디오 미리듣기
                            </>
                        )}
                    </button>
                    <button onClick={onNext} className="flex-1 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
                        비디오 미리보기
                    </button>
                </div>
            </div>

        </aside>
    </div>
  );
};

export default ScriptEditor;