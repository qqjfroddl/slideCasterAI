import React from 'react';
import { AppStep } from '../types';

interface NavbarProps {
  currentStep: AppStep;
  goToStep: (step: AppStep) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentStep, goToStep }) => {
  const isLanding = currentStep === AppStep.Landing;

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-gray-200 dark:border-[#283039] bg-white dark:bg-[#111418] px-6 py-3 h-16">
      <div className="flex items-center gap-4 cursor-pointer" onClick={() => goToStep(AppStep.Landing)}>
        <div className="flex items-center justify-center size-8 rounded bg-primary/10 text-primary">
          <span className="material-symbols-outlined text-2xl">slideshow</span>
        </div>
        <h2 className="text-lg font-bold leading-tight tracking-[-0.015em] text-slate-900 dark:text-white">
          SlideCaster
        </h2>
      </div>

      {!isLanding && (
        <div className="hidden md:flex flex-1 justify-center max-w-xl mx-auto">
          <div className="flex items-center gap-4 text-sm font-medium">
            <div 
                className={`flex items-center gap-2 ${currentStep >= AppStep.ReviewSlides ? 'text-primary' : 'text-gray-400'}`}
                onClick={() => currentStep > AppStep.ReviewSlides && goToStep(AppStep.ReviewSlides)}
            >
              <span className={`flex items-center justify-center size-6 rounded-full text-xs border ${currentStep >= AppStep.ReviewSlides ? 'bg-primary text-white border-primary' : 'border-gray-400'}`}>1</span>
              <span>검토</span>
            </div>
            <div className="w-8 h-[1px] bg-gray-300 dark:bg-gray-700"></div>
            
            <div 
                className={`flex items-center gap-2 ${currentStep >= AppStep.ScriptConfig ? 'text-primary' : 'text-gray-400'}`}
                 onClick={() => currentStep > AppStep.ScriptConfig && goToStep(AppStep.ScriptConfig)}
            >
              <span className={`flex items-center justify-center size-6 rounded-full text-xs border ${currentStep >= AppStep.ScriptConfig ? 'bg-primary text-white border-primary' : 'border-gray-400'}`}>2</span>
              <span>설정</span>
            </div>
             <div className="w-8 h-[1px] bg-gray-300 dark:bg-gray-700"></div>

            <div 
                className={`flex items-center gap-2 ${currentStep >= AppStep.ScriptEditor ? 'text-primary' : 'text-gray-400'}`}
                 onClick={() => currentStep > AppStep.ScriptEditor && goToStep(AppStep.ScriptEditor)}
            >
              <span className={`flex items-center justify-center size-6 rounded-full text-xs border ${currentStep >= AppStep.ScriptEditor ? 'bg-primary text-white border-primary' : 'border-gray-400'}`}>3</span>
              <span>대본</span>
            </div>
             <div className="w-8 h-[1px] bg-gray-300 dark:bg-gray-700"></div>

             <div className={`flex items-center gap-2 ${currentStep >= AppStep.Sync ? 'text-primary' : 'text-gray-400'}`}>
              <span className={`flex items-center justify-center size-6 rounded-full text-xs border ${currentStep >= AppStep.Sync ? 'bg-primary text-white border-primary' : 'border-gray-400'}`}>4</span>
              <span>내보내기</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        {isLanding ? (
           <>
            {/* Unused buttons removed as requested */}
            <button className="px-4 py-2 text-sm font-bold bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors">시작하기</button>
           </>
        ) : (
            <div className="flex items-center gap-3">
                <div className="size-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 border border-white/20"></div>
            </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;