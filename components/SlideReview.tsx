import React, { useState } from 'react';
import { Slide } from '../types';

interface SlideReviewProps {
  slides: Slide[];
  onNext: () => void;
  setSlides: (slides: Slide[]) => void;
}

const SlideReview: React.FC<SlideReviewProps> = ({ slides, onNext, setSlides }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewSlide, setPreviewSlide] = useState<Slide | null>(null);

  // Delete a single slide
  const handleDelete = (id: string) => {
    if (window.confirm('정말 이 슬라이드를 삭제하시겠습니까?')) {
        setSlides(slides.filter(s => s.id !== id));
    }
  };

  return (
    <div className="flex-1 overflow-y-auto relative">
      {/* Preview Modal */}
      {previewSlide && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setPreviewSlide(null)}>
              <button className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors">
                  <span className="material-symbols-outlined text-4xl">close</span>
              </button>
              <div className="max-w-5xl w-full max-h-[90vh] flex flex-col gap-4" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between text-white">
                      <h3 className="text-xl font-bold">{previewSlide.title || `슬라이드 ${previewSlide.pageNumber}`}</h3>
                      <span className="px-3 py-1 bg-white/20 rounded-full text-sm">{previewSlide.pageNumber} 페이지</span>
                  </div>
                  <img src={previewSlide.imageUrl} alt="전체 미리보기" className="w-full h-auto max-h-[80vh] object-contain rounded-lg bg-black border border-white/10" />
              </div>
          </div>
      )}

      <div className="layout-container flex flex-col max-w-[1400px] mx-auto w-full px-6 py-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 animate-fade-in-up">
          <div className="flex flex-col gap-2 max-w-2xl">
            <h1 className="text-3xl font-black leading-tight tracking-tight text-slate-900 dark:text-white">슬라이드 검토</h1>
            <p className="text-slate-500 dark:text-slate-400">
                PDF에서 슬라이드를 추출했습니다. 영상에 포함할 슬라이드를 검토하고 정리하세요.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button 
                onClick={onNext}
                disabled={slides.length === 0}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <span>대본 생성</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 bg-white dark:bg-[#1e252e] p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4 text-sm font-medium text-slate-500 dark:text-slate-400 pl-2">
                <span className="text-slate-900 dark:text-white font-bold">{slides.length}개 슬라이드</span>
            </div>

            {/* View Mode Toggles */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#101922] p-1 rounded-lg">
                 <button 
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-[#283039] text-primary shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`} 
                    title="그리드 뷰"
                 >
                    <span className="material-symbols-outlined text-[20px]">grid_view</span>
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-[#283039] text-primary shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`} 
                    title="리스트 뷰"
                >
                    <span className="material-symbols-outlined text-[20px]">view_list</span>
                </button>
            </div>
        </div>

        {/* Content Area */}
        {slides.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <span className="material-symbols-outlined text-6xl mb-4 text-slate-300 dark:text-slate-700">style</span>
                <p className="text-lg font-medium">사용 가능한 슬라이드가 없습니다.</p>
                <p className="text-sm">시작하려면 PDF를 업로드하세요.</p>
            </div>
        ) : (
            <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : 'flex flex-col gap-3'} pb-20`}>
                {slides.map((slide) => {
                    return (
                        <div 
                            key={slide.id} 
                            className={`group relative rounded-xl border transition-all shadow-sm hover:shadow-md cursor-default select-none
                                bg-white dark:bg-[#1a2027] border-slate-200 dark:border-slate-800 hover:border-primary/50
                                ${viewMode === 'list' ? 'flex items-center gap-4 p-3 h-24' : 'flex flex-col gap-3 p-3'}
                            `}
                        >
                            
                            {/* Image Container */}
                            <div className={`relative overflow-hidden rounded-lg bg-slate-100 dark:bg-[#111418] border border-slate-100 dark:border-slate-800
                                ${viewMode === 'list' ? 'w-32 aspect-video shrink-0' : 'w-full aspect-video'}
                            `}>
                                <img src={slide.imageUrl} alt={`슬라이드 ${slide.pageNumber}`} className="w-full h-full object-cover" />
                                
                                {/* Overlay Actions */}
                                <div className={`absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center gap-2 transition-opacity duration-200 opacity-0 group-hover:opacity-100`}>
                                     <button 
                                        onClick={(e) => { e.stopPropagation(); setPreviewSlide(slide); }}
                                        className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white backdrop-blur-md transition-colors"
                                        title="미리보기"
                                     >
                                        <span className="material-symbols-outlined text-[20px]">visibility</span>
                                    </button>
                                     <button 
                                        onClick={(e) => { e.stopPropagation(); handleDelete(slide.id); }}
                                        className="p-2 bg-red-500/80 hover:bg-red-600 rounded-full text-white backdrop-blur-md transition-colors"
                                        title="삭제"
                                     >
                                        <span className="material-symbols-outlined text-[20px]">delete</span>
                                    </button>
                                </div>
                            </div>

                            {/* Info */}
                            <div className={`flex flex-col flex-1 min-w-0 ${viewMode === 'list' ? 'justify-center' : ''}`}>
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col min-w-0">
                                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate pr-2">
                                            {slide.title || `슬라이드 ${slide.pageNumber}`}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">대본 생성 준비 완료</p>
                                    </div>
                                    <div className="px-2 py-1 bg-slate-100 dark:bg-[#283039] rounded text-xs text-slate-500 dark:text-slate-400 font-mono shrink-0">
                                        {slide.pageNumber} 페이지
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        )}
      </div>
    </div>
  );
};

export default SlideReview;