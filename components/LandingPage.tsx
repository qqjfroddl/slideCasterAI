import React, { useRef, useState } from 'react';

interface LandingPageProps {
  onFileSelect: (file: File) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onFileSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        onFileSelect(file);
      } else {
        alert('유효한 PDF 파일을 업로드해주세요.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.type === 'application/pdf') {
        onFileSelect(file);
      } else {
        alert('유효한 PDF 파일을 업로드해주세요.');
      }
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 animate-fade-in">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="application/pdf" 
        className="hidden" 
      />
      
      <div className="flex flex-col items-center text-center gap-8 max-w-4xl w-full">
        
        <div className="space-y-6">
            <h1 className="text-4xl md:text-6xl font-black leading-tight tracking-tighter text-slate-900 dark:text-white">
            슬라이드를 순식간에 <span className="text-primary">영상</span>으로
            </h1>
            <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
            PDF를 업로드하세요. AI가 대본을 작성하고, 목소리를 입히고, 자막을 자동으로 동기화하여 영상을 제작합니다.
            </p>
        
            <div className="flex flex-wrap justify-center gap-4">
                {['AI 대본 작성', 'TTS 음성', '자동 자막'].map((feature) => (
                    <div key={feature} className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-[#1c2127] border border-transparent dark:border-slate-800">
                        <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                        <span className="text-sm font-medium dark:text-slate-200">{feature}</span>
                    </div>
                ))}
            </div>
        </div>

        {/* Upload Area */}
        <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleButtonClick}
            className={`w-full max-w-2xl group cursor-pointer relative flex flex-col items-center justify-center gap-6 rounded-2xl border-2 border-dashed px-6 py-20 transition-all 
                ${isDragging 
                    ? 'border-primary bg-blue-50/50 dark:bg-primary/5 scale-[1.02]' 
                    : 'border-slate-300 dark:border-[#3b4754] bg-white dark:bg-[#1c2127] hover:border-primary dark:hover:border-primary hover:bg-blue-50/50 dark:hover:bg-[#1c2127]/80'
                }`}
        >
            <div className="flex size-20 items-center justify-center rounded-full bg-blue-50 dark:bg-primary/10 text-primary mb-2 group-hover:scale-110 transition-transform duration-300">
                <span className="material-symbols-outlined text-[40px]">cloud_upload</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center z-10">
                <p className="text-xl font-bold leading-tight text-slate-900 dark:text-white">
                    {isDragging ? 'PDF를 여기에 놓으세요' : 'PDF를 드래그 앤 드롭하세요'}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    또는 클릭하여 파일 선택 (최대 50MB)
                </p>
            </div>
            <button className="flex items-center justify-center rounded-lg h-12 px-8 bg-primary hover:bg-primary-hover text-white text-base font-bold shadow-lg shadow-blue-500/20 transition-all z-10 pointer-events-none">
                PDF 파일 선택
            </button>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl mt-12 text-left">
            {[
                { icon: 'cloud_upload', title: '1. 업로드', desc: 'PDF 슬라이드를 업로드하세요. 시각적 내용을 안전하게 추출하고 분석합니다.' },
                { icon: 'auto_awesome', title: '2. 생성', desc: 'AI가 각 슬라이드를 분석하여 매력적인 대본을 작성하고 전문적인 내레이션을 생성합니다.' },
                { icon: 'download', title: '3. 내보내기', desc: '영상을 미리 보고, 필요한 경우 편집한 후 최종 WebM 파일을 다운로드하세요.' }
            ].map((step) => (
                <div key={step.title} className="flex flex-col gap-4 p-6 rounded-xl border border-slate-200 dark:border-[#283039] bg-white dark:bg-[#1c2127] hover:border-primary/50 transition-colors">
                    <div className="size-12 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-[#283039] text-primary">
                        <span className="material-symbols-outlined">{step.icon}</span>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{step.desc}</p>
                    </div>
                </div>
            ))}
        </div>
      </div>
    </main>
  );
};

export default LandingPage;