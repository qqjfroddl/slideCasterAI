import React, { useState, useRef } from 'react';
import { Slide, SubtitleStyle } from '../types';
import { decodeBase64, decodeAudioData } from '../utils/audioUtils';
import { hexToRgba } from '../utils/styleUtils';

interface ExportPageProps {
  slides: Slide[];
  subtitleStyle: SubtitleStyle;
  onBack: () => void;
}

const ExportPage: React.FC<ExportPageProps> = ({ slides, subtitleStyle, onBack }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resolution, setResolution] = useState("1080p (Full HD)");
  const [includeSubtitles, setIncludeSubtitles] = useState(true); // New state for subtitle toggle
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Helper to split text (same as SyncStudio)
  const getSentences = (text: string) => {
      if (!text) return [];
      const matches = text.match(/[^.!?,\n]+([.!?,\n]+|$)/g);
      if (!matches) return [text];
      return matches.map(s => s.trim()).filter(s => s.length > 0);
  };

  const handleExport = async () => {
      if (!canvasRef.current) return;
      
      setIsProcessing(true);
      setProgress(0);

      try {
          // Setup Canvas
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error("No canvas context");

          // Resolution settings
          const is720p = resolution.startsWith('720p');
          const width = is720p ? 1280 : 1920;
          const height = is720p ? 720 : 1080;
          const scaleFactor = is720p ? (720/1080) : 1; // Scale based on 1080p base size

          canvas.width = width;
          canvas.height = height;

          // Setup Audio & Recording
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          const audioCtx = new AudioContextClass({ sampleRate: 24000 });
          const dest = audioCtx.createMediaStreamDestination();
          
          const canvasStream = canvas.captureStream(30); // 30 FPS
          const combinedStream = new MediaStream([
              ...canvasStream.getVideoTracks(),
              ...dest.stream.getAudioTracks()
          ]);

          // Use WebM format which is widely supported for recording in browsers
          const recorder = new MediaRecorder(combinedStream, {
              mimeType: 'video/webm;codecs=vp9'
          });

          const chunks: Blob[] = [];
          recorder.ondataavailable = (e) => {
              if (e.data.size > 0) chunks.push(e.data);
          };

          recorder.start();

          // Render Loop
          for (let i = 0; i < slides.length; i++) {
              const slide = slides[i];
              setProgress(Math.round((i / slides.length) * 100));

              // 1. Draw Image
              const img = new Image();
              img.src = slide.imageUrl;
              await new Promise(r => { img.onload = r; });
              
              // 2. Prepare Audio
              let audioBuffer: AudioBuffer | null = null;
              if (slide.audioData) {
                  const audioBytes = decodeBase64(slide.audioData);
                  audioBuffer = await decodeAudioData(audioBytes, audioCtx);
              }

              // 3. Prepare Subtitles (Only needed if enabled)
              let sentenceTiming: { text: string; endProgress: number }[] = [];
              if (includeSubtitles) {
                  const scriptText = slide.script || "";
                  const sentences = getSentences(scriptText);
                  const totalChars = sentences.reduce((acc, s) => acc + s.length, 0);
                  let accumChars = 0;
                  sentenceTiming = sentences.map(s => {
                      accumChars += s.length;
                      return { text: s, endProgress: totalChars > 0 ? accumChars / totalChars : 1 };
                  });
              }

              // 4. Play & Animate
              const duration = audioBuffer ? audioBuffer.duration : 3; // Default 3s if no audio
              const startTime = audioCtx.currentTime;

              if (audioBuffer) {
                  const source = audioCtx.createBufferSource();
                  source.buffer = audioBuffer;
                  source.connect(dest);
                  source.start(startTime);
              }

              // Animation loop for this slide
              const startRenderTime = performance.now();
              while (performance.now() - startRenderTime < duration * 1000) {
                  const elapsed = (performance.now() - startRenderTime) / 1000;
                  const slideProgress = Math.min(elapsed / duration, 1.0);

                  // Clear
                  ctx.fillStyle = 'black';
                  ctx.fillRect(0, 0, width, height);

                  // Draw Image (Contain)
                  const scale = Math.min(width / img.width, height / img.height);
                  const x = (width / 2) - (img.width / 2) * scale;
                  const y = (height / 2) - (img.height / 2) * scale;
                  ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

                  // Draw Subtitle (Conditional)
                  if (includeSubtitles) {
                      let currentText = "";
                      const currentSegment = sentenceTiming.find(s => slideProgress <= s.endProgress);
                      if (currentSegment) {
                          currentText = currentSegment.text;
                      } else if (sentenceTiming.length > 0) {
                          currentText = sentenceTiming[sentenceTiming.length - 1].text;
                      }

                      if (currentText) {
                          const fontSize = subtitleStyle.fontSize * scaleFactor;
                          const fontFamilyClean = subtitleStyle.fontFamily.split(',')[0].replace(/['"]/g, '');
                          ctx.font = `500 ${fontSize}px ${fontFamilyClean}, sans-serif`;
                          ctx.textAlign = 'center';
                          ctx.textBaseline = 'middle';
                          
                          const textMetrics = ctx.measureText(currentText);
                          const textWidth = textMetrics.width;
                          const padding = 20 * scaleFactor;
                          const boxHeight = (fontSize * 1.5) + (padding); // Dynamic height based on font size
                          const boxY = height - (height * 0.1); // 10% from bottom

                          // Background Box
                          ctx.fillStyle = hexToRgba(subtitleStyle.backgroundColor, subtitleStyle.backgroundOpacity);
                          const boxX = (width/2) - (textWidth/2) - padding;
                          const boxTop = boxY - (boxHeight/2);
                          
                          // Draw rounded rect manually or use fillRect
                          ctx.beginPath();
                          ctx.roundRect(boxX, boxTop, textWidth + (padding*2), boxHeight, 8 * scaleFactor);
                          ctx.fill();
                          
                          // Text
                          ctx.fillStyle = subtitleStyle.textColor;
                          ctx.fillText(currentText, width/2, boxY);
                      }
                  }

                  // Wait for next frame (approx 30fps)
                  await new Promise(r => setTimeout(r, 33));
              }
          }

          recorder.stop();
          
          await new Promise<void>(resolve => {
            recorder.onstop = () => resolve();
          });

          // Download
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          
          const link = document.createElement('a');
          link.href = url;
          link.download = `SlideCaster_Rendered_${Date.now()}.webm`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          audioCtx.close();

      } catch (e) {
          console.error("Export failed:", e);
          alert("렌더링에 실패했습니다. 다시 시도해주세요.");
      } finally {
          setIsProcessing(false);
          setProgress(0);
      }
  };

  return (
    <div className="flex-1 flex justify-center py-8 px-4 md:px-8 overflow-y-auto">
      {/* Hidden Canvas for Rendering */}
      <canvas ref={canvasRef} className="hidden" />

      <div className="max-w-6xl w-full flex flex-col gap-6">
        
        {/* Header */}
        <div className="flex flex-col gap-4">
            <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-primary transition-colors w-fit group">
                <span className="material-symbols-outlined text-sm transition-transform group-hover:-translate-x-1">arrow_back</span>
                <span className="text-sm font-medium">에디터로 돌아가기</span>
            </button>
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">검토 및 내보내기</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-2">
            
            {/* Left: Preview */}
            <div className="lg:col-span-2 flex flex-col gap-4">
                <div className="bg-white dark:bg-[#1c2127] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-[#1c2127]">
                        <div className="flex items-center gap-2">
                             <span className="material-symbols-outlined text-slate-400 text-lg">movie</span>
                             <span className="text-sm font-medium text-slate-700 dark:text-slate-200">최종_영상.webm</span>
                        </div>
                        <span className="text-xs font-bold bg-green-500/10 text-green-500 px-2 py-1 rounded">준비됨</span>
                    </div>
                    {/* Just a static preview image of first slide for the UI */}
                    <div className="relative aspect-video w-full bg-black group flex items-center justify-center">
                         {slides[0] && (
                             <img src={slides[0].imageUrl} alt="미리보기" className="absolute inset-0 w-full h-full object-contain opacity-50" />
                         )}
                         <div className="z-10 size-20 rounded-full bg-primary/90 text-white flex items-center justify-center shadow-2xl">
                             <span className="material-symbols-outlined text-5xl ml-1">play_arrow</span>
                         </div>
                    </div>
                </div>
                 <div className="flex gap-6 px-2 text-sm text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-lg text-green-500">check_circle</span>
                        <span>자막 생성됨 ({slides.length} 슬라이드)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`material-symbols-outlined text-lg ${includeSubtitles ? 'text-green-500' : 'text-slate-400'}`}>
                            {includeSubtitles ? 'check_circle' : 'cancel'}
                        </span>
                        <span>{includeSubtitles ? '자막 포함 (Burn-in)' : '자막 없음 (Clean Feed)'}</span>
                    </div>
                </div>
            </div>

            {/* Right: Settings */}
            <div className="flex flex-col gap-6">
                <div className="bg-white dark:bg-[#1c2127] rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col h-full shadow-sm">
                    <h3 className="text-xl font-bold mb-6 text-slate-900 dark:text-white">내보내기 설정</h3>
                    
                    <div className="flex flex-col gap-5 flex-1">
                        
                        {/* Resolution Setting */}
                        <label className="flex flex-col gap-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">해상도</span>
                            <select 
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                className="w-full h-11 px-4 bg-slate-50 dark:bg-[#101922] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                            >
                                <option>1080p (Full HD)</option>
                                <option>720p (HD)</option>
                            </select>
                        </label>

                        {/* Subtitle Toggle */}
                        <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#101922] border border-slate-200 dark:border-slate-700">
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-slate-900 dark:text-white">자막 포함하기</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">영상에 자막을 직접 입힙니다</span>
                            </div>
                            <button 
                                onClick={() => setIncludeSubtitles(!includeSubtitles)}
                                className={`relative w-12 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary ${includeSubtitles ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}
                            >
                                <div className={`absolute top-1 left-1 bg-white rounded-full size-4 shadow-sm transition-transform duration-200 ${includeSubtitles ? 'translate-x-6' : 'translate-x-0'}`}></div>
                            </button>
                        </div>

                        <div className="flex items-center justify-between py-2 mt-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">포맷</span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">WebM</span>
                        </div>

                         <div className="grid grid-cols-2 gap-4 mt-2">
                            <div className="bg-slate-50 dark:bg-[#101922] p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">상태</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                    {isProcessing ? `${progress}%` : '대기중'}
                                </p>
                            </div>
                            <div className="bg-slate-50 dark:bg-[#101922] p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">슬라이드</p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">{slides.length}개</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8">
                         <button 
                            onClick={handleExport}
                            disabled={isProcessing}
                            className="w-full bg-primary hover:bg-primary-hover text-white font-bold text-lg py-4 px-6 rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
                         >
                            {isProcessing ? (
                                <>
                                    <span className="material-symbols-outlined animate-spin">sync</span>
                                    비디오 렌더링 중...
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined">movie_creation</span>
                                    WebM 생성
                                </>
                            )}
                        </button>
                    </div>
                </div>
                
                 <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex gap-3 items-start">
                    <span className="material-symbols-outlined text-primary mt-0.5">info</span>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        브라우저에서 비디오가 렌더링되어 .webm 파일로 다운로드됩니다. 슬라이드 수에 따라 시간이 걸릴 수 있습니다.
                    </p>
                </div>
            </div>

        </div>

      </div>
    </div>
  );
};

export default ExportPage;