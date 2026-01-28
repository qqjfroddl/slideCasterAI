import React, { useState } from 'react';
import Navbar from './components/Navbar';
import LandingPage from './components/LandingPage';
import SlideReview from './components/SlideReview';
import ScriptConfig from './components/ScriptConfig';
import ScriptEditor from './components/ScriptEditor';
import SyncStudio from './components/SyncStudio';
import ExportPage from './components/ExportPage';
import { AppStep, Slide, Audience, ScriptLength, Voice, Speed, SubtitleStyle } from './types';
import { convertPdfToImages } from './utils/pdfUtils';

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<AppStep>(AppStep.Landing);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [audience, setAudience] = useState<Audience>(Audience.University);
  const [length, setLength] = useState<ScriptLength>(ScriptLength.Medium);
  const [voice, setVoice] = useState<Voice>('Kore');
  const [speed, setSpeed] = useState<Speed>(Speed.Normal);
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>({
    fontFamily: 'Inter, sans-serif',
    fontSize: 40,
    textColor: '#ffffff',
    backgroundColor: '#000000',
    backgroundOpacity: 0.7,
  });
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);

  const handleFileSelect = async (file: File) => {
    setIsProcessingPdf(true);
    try {
      const images = await convertPdfToImages(file);
      const newSlides: Slide[] = images.map((img, index) => ({
        id: `slide-${index}-${Date.now()}`,
        pageNumber: index + 1,
        status: 'Ready',
        title: `슬라이드 ${index + 1}`,
        imageUrl: img,
      }));
      
      setSlides(newSlides);
      setCurrentStep(AppStep.ReviewSlides);
    } catch (error) {
      console.error(error);
      alert("PDF 처리 실패. 다른 파일을 시도해주세요.");
    } finally {
      setIsProcessingPdf(false);
    }
  };

  const updateSlideScript = (id: string, script: string) => {
      setSlides(prev => prev.map(s => s.id === id ? { ...s, script } : s));
  };

  const updateSlideAudio = (id: string, audioData: string) => {
      setSlides(prev => prev.map(s => s.id === id ? { ...s, audioData } : s));
  };

  const renderStep = () => {
    switch (currentStep) {
      case AppStep.Landing:
        return <LandingPage onFileSelect={handleFileSelect} />;
      case AppStep.ReviewSlides:
        return (
          <SlideReview 
            slides={slides} 
            setSlides={setSlides} 
            onNext={() => setCurrentStep(AppStep.ScriptConfig)} 
          />
        );
      case AppStep.ScriptConfig:
        return (
          <ScriptConfig 
            slides={slides} 
            onNext={(aud, len, v, s, subStyle) => {
                setAudience(aud);
                setLength(len);
                setVoice(v);
                setSpeed(s);
                setSubtitleStyle(subStyle);
                setCurrentStep(AppStep.ScriptEditor);
            }}
            onBack={() => setCurrentStep(AppStep.ReviewSlides)} 
          />
        );
      case AppStep.ScriptEditor:
        return (
          <ScriptEditor 
            slides={slides}
            audience={audience}
            length={length}
            voice={voice}
            speed={speed}
            onNext={() => setCurrentStep(AppStep.Sync)}
            onBack={() => setCurrentStep(AppStep.ScriptConfig)}
            updateSlideScript={updateSlideScript}
            updateSlideAudio={updateSlideAudio}
          />
        );
      case AppStep.Sync:
        return (
            <SyncStudio 
                slides={slides}
                voice={voice}
                speed={speed}
                subtitleStyle={subtitleStyle}
                onNext={() => setCurrentStep(AppStep.Export)}
                onBack={() => setCurrentStep(AppStep.ScriptEditor)}
                updateSlideAudio={updateSlideAudio}
            />
        );
      case AppStep.Export:
        return (
            <ExportPage 
              slides={slides}
              subtitleStyle={subtitleStyle}
              onBack={() => setCurrentStep(AppStep.Sync)} 
            />
        );
      default:
        return <LandingPage onFileSelect={handleFileSelect} />;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background-light dark:bg-background-dark text-slate-900 dark:text-white transition-colors duration-200">
      <Navbar currentStep={currentStep} goToStep={setCurrentStep} />
      
      {isProcessingPdf && (
        <div className="fixed inset-0 z-[60] bg-white/80 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center flex-col gap-4">
           <div className="size-16 rounded-full border-4 border-slate-200 dark:border-slate-700 border-t-primary animate-spin"></div>
           <p className="text-lg font-bold text-slate-900 dark:text-white">PDF 처리 중...</p>
           <p className="text-sm text-slate-500 dark:text-slate-400">고품질 슬라이드 추출 중</p>
        </div>
      )}

      {renderStep()}
    </div>
  );
};

export default App;