import React, { useEffect, useState, useRef } from 'react';
import { Slide, Voice, Speed, SubtitleStyle } from '../types';
import { generateSpeech } from '../services/geminiService';
import { AudioPlayer, playAudioData } from '../utils/audioUtils';
import { hexToRgba } from '../utils/styleUtils';

interface SyncStudioProps {
  slides: Slide[];
  voice: Voice;
  speed: Speed;
  subtitleStyle: SubtitleStyle;
  onNext: () => void;
  onBack: () => void;
  updateSlideAudio: (id: string, audioData: string) => void;
}

const SyncStudio: React.FC<SyncStudioProps> = ({ slides, voice, speed, subtitleStyle, onNext, onBack, updateSlideAudio }) => {
  const [isPreparing, setIsPreparing] = useState(true);
  const [preparationProgress, setPreparationProgress] = useState({ current: 0, total: 0 });
  
  const [isPlaying, setIsPlaying] = useState(false);
  // Use a ref to track playing state inside async loops and callbacks to avoid stale closures
  const isPlayingRef = useRef(false);
  
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [currentSubtitle, setCurrentSubtitle] = useState("");
  
  const currentPlayerRef = useRef<AudioPlayer | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Helper to split text into short phrases for subtitles
  const getSentences = (text: string) => {
      if (!text) return [];
      // Split by period, question mark, exclamation, newline, OR comma to keep segments short (single line)
      const matches = text.match(/[^.!?,\n]+([.!?,\n]+|$)/g);
      if (!matches) return [text];
      return matches.map(s => s.trim()).filter(s => s.length > 0);
  };

  // 1. Preparation Phase: Ensure all slides have audio
  useEffect(() => {
    const prepareAudio = async () => {
        setIsPreparing(true);
        let missingAudioCount = 0;
        
        for (const slide of slides) {
            if (!slide.audioData && slide.script) {
                missingAudioCount++;
            }
        }

        setPreparationProgress({ current: 0, total: missingAudioCount });
        
        let processed = 0;
        for (const slide of slides) {
            if (!slide.audioData && slide.script) {
                const audio = await generateSpeech(slide.script, voice, speed);
                if (audio) {
                    updateSlideAudio(slide.id, audio);
                }
                processed++;
                setPreparationProgress({ current: processed, total: missingAudioCount });
            }
        }
        setIsPreparing(false);
    };

    prepareAudio();
    
    // Cleanup on unmount
    return () => {
        stopPlayback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  // Reset subtitle when slide changes manually or automatically
  useEffect(() => {
      const slide = slides[currentSlideIndex];
      if (slide && slide.script) {
          const sentences = getSentences(slide.script);
          setCurrentSubtitle(sentences[0] || "");
      } else {
          setCurrentSubtitle("");
      }
  }, [currentSlideIndex, slides]);


  const stopPlayback = () => {
      setIsPlaying(false);
      isPlayingRef.current = false;
      
      if (currentPlayerRef.current) {
          currentPlayerRef.current.stop();
          currentPlayerRef.current = null;
      }
      if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
      }
  };

  const startPlayback = () => {
      setIsPlaying(true);
      isPlayingRef.current = true;
      runSequence(currentSlideIndex);
  };

  const runSequence = async (startIndex: number) => {
      for (let i = startIndex; i < slides.length; i++) {
          // If stopped, break immediately
          if (!isPlayingRef.current) break;

          setCurrentSlideIndex(i);
          const slide = slides[i];
          const scriptText = slide.script || "";
          
          // Prepare subtitle timing
          const sentences = getSentences(scriptText);
          const totalChars = sentences.reduce((acc, s) => acc + s.length, 0);
          
          // Calculate cumulative normalized end times (0.0 to 1.0) for each sentence
          let accumChars = 0;
          const sentenceTiming = sentences.map(s => {
              accumChars += s.length;
              return { text: s, endProgress: totalChars > 0 ? accumChars / totalChars : 1 };
          });

          if (!slide.audioData) {
               // Fallback for no audio: just show full text or first sentence for a few seconds
               setCurrentSubtitle(sentences[0] || scriptText);
               await new Promise(resolve => setTimeout(resolve, 3000));
               continue; 
          }

          // Play Audio with subtitle sync
          try {
              await new Promise<void>((resolve, reject) => {
                  let startTime = 0;
                  let duration = 0;

                  const updateSubtitleLoop = () => {
                      if (!startTime || !duration) return;
                      
                      // Check ref to ensure we stop updating if paused
                      if (!isPlayingRef.current) return;

                      const elapsed = (Date.now() - startTime) / 1000;
                      const progress = Math.min(elapsed / duration, 1.0);

                      // Find which sentence we are in
                      const currentSegment = sentenceTiming.find(s => progress <= s.endProgress);
                      if (currentSegment) {
                          setCurrentSubtitle(currentSegment.text);
                      } else if (sentenceTiming.length > 0) {
                          setCurrentSubtitle(sentenceTiming[sentenceTiming.length - 1].text);
                      }

                      if (progress < 1.0 && isPlayingRef.current) {
                          animationFrameRef.current = requestAnimationFrame(updateSubtitleLoop);
                      }
                  };

                  const player = playAudioData(slide.audioData, (audioDuration) => {
                      duration = audioDuration;
                      startTime = Date.now();
                      updateSubtitleLoop();
                  });
                  
                  currentPlayerRef.current = player;

                  player.promise
                    .then(() => {
                        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
                        resolve();
                    })
                    .catch((e) => {
                        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
                        reject(e);
                    });
              });
          } catch (e) {
              // Playback stopped or failed
              break;
          }

          // If stopped externally during the audio play, break the loop
          if (!isPlayingRef.current) {
              break;
          }
      }
      
      // Sequence finished
      if (isPlayingRef.current) {
          setIsPlaying(false);
          isPlayingRef.current = false;
          setCurrentSlideIndex(0);
      }
  };

  const currentSlide = slides[currentSlideIndex];

  return (
    <div className="flex flex-col h-full bg-[#111418] text-white">
        
        {/* Header / Toolbar */}
        <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-[#111418]">
             <div className="flex items-center gap-4">
                <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                    <span className="material-symbols-outlined">arrow_back</span>
                    이전
                </button>
                <h2 className="text-lg font-bold">비디오 미리보기</h2>
             </div>
             <div>
                 <button 
                    onClick={onNext}
                    className="bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-primary/20"
                 >
                     <span className="material-symbols-outlined">movie</span>
                     WebM 내보내기
                 </button>
             </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-10 overflow-hidden relative">
            
            {/* Loading Overlay */}
            {isPreparing && (
                <div className="absolute inset-0 z-50 bg-[#111418]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-6">
                    <div className="relative size-20">
                         <div className="absolute inset-0 rounded-full border-4 border-slate-700"></div>
                         <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
                    </div>
                    <div className="text-center">
                        <h3 className="text-xl font-bold mb-2">오디오 생성 중...</h3>
                        <p className="text-slate-400">슬라이드 {preparationProgress.total}장에 대한 음성을 합성하고 있습니다</p>
                        <p className="text-primary font-mono mt-2">{preparationProgress.current} / {preparationProgress.total}</p>
                    </div>
                </div>
            )}

            {/* Video Player Container */}
            <div className="relative w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-800 ring-1 ring-white/10 group">
                
                {/* Slide Image */}
                <div className="absolute inset-0 bg-contain bg-center bg-no-repeat bg-black transition-all duration-500" 
                     style={{ backgroundImage: currentSlide ? `url(${currentSlide.imageUrl})` : 'none' }}>
                </div>

                {/* Subtitle Overlay (Custom Style) */}
                <div className="absolute bottom-8 left-0 right-0 flex justify-center px-8 text-center pointer-events-none">
                     <div 
                        style={{
                            fontFamily: subtitleStyle.fontFamily,
                            // Apply scaling for the preview box (assuming ~1000px width on desktop vs 1920px video)
                            // Using a fixed scale of 0.6 for better preview fit
                            fontSize: `${subtitleStyle.fontSize * 0.6}px`, 
                            color: subtitleStyle.textColor,
                            backgroundColor: hexToRgba(subtitleStyle.backgroundColor, subtitleStyle.backgroundOpacity),
                        }}
                        className="inline-block px-4 py-2 rounded-lg font-medium shadow-lg max-w-[90%] transition-all duration-150"
                    >
                        {currentSubtitle}
                     </div>
                </div>

                {/* Play/Pause Overlay (Center) - Only shows when paused */}
                {!isPlaying && !isPreparing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[1px] cursor-pointer" onClick={startPlayback}>
                         <div className="size-20 md:size-24 rounded-full bg-primary/90 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform duration-300 group-hover:bg-primary-hover">
                            <span className="material-symbols-outlined text-5xl md:text-6xl ml-2">play_arrow</span>
                        </div>
                    </div>
                )}

                {/* Top Info */}
                <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-start opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div>
                        <h3 className="text-lg font-bold text-white shadow-black drop-shadow-md">{currentSlide?.title || `슬라이드 ${currentSlideIndex + 1}`}</h3>
                        <p className="text-sm text-slate-300">{currentSlideIndex + 1} / {slides.length}</p>
                    </div>
                </div>

                {/* Bottom Controls */}
                <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/90 to-transparent flex items-center px-6 gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                     <button onClick={isPlaying ? stopPlayback : startPlayback} className="text-white hover:text-primary transition-colors">
                         <span className="material-symbols-outlined text-3xl">{isPlaying ? 'pause' : 'play_arrow'}</span>
                     </button>
                     
                     {/* Progress Bar (Simulated for slide count) */}
                     <div className="flex-1 h-1.5 bg-white/20 rounded-full overflow-hidden flex gap-0.5 cursor-pointer">
                        {slides.map((_, idx) => (
                            <div 
                                key={idx} 
                                onClick={() => {
                                    stopPlayback();
                                    setCurrentSlideIndex(idx);
                                }}
                                className={`h-full flex-1 rounded-full transition-colors hover:bg-primary/70 ${idx < currentSlideIndex ? 'bg-primary' : idx === currentSlideIndex ? 'bg-white' : 'bg-white/10'}`}
                            ></div>
                        ))}
                     </div>

                     <div className="text-xs font-mono text-slate-300">
                         {currentSlideIndex + 1} / {slides.length}
                     </div>
                </div>

            </div>

        </div>
    </div>
  );
};

export default SyncStudio;