
import React, { useState, useRef, useEffect } from 'react';
import { BannerData } from '../types';
import { ShieldCheck, Code, Eye, Download, Image as ImageIcon, CheckCircle2, Layers, FileType, FileText, ArrowLeftRight, Split, Loader2 } from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

interface BannerPreviewProps {
    history: BannerData[];
    isAnalyzing: boolean;
    abVariants?: BannerData[];
    isGenerating?: boolean;
}

export const BannerPreview: React.FC<BannerPreviewProps> = ({ history, isAnalyzing, abVariants = [], isGenerating = false }) => {
    const [viewMode, setViewMode] = useState<'preview' | 'code' | 'comparison'>('preview');
    const [selectedVersionIndex, setSelectedVersionIndex] = useState<number>(-1);
    const [isExporting, setIsExporting] = useState(false);
    const [exportType, setExportType] = useState<string | null>(null);
    const [sliderPos, setSliderPos] = useState(50);
    
    const [rotate, setRotate] = useState({ x: 0, y: 0 });
    const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    const bannerRef = useRef<HTMLDivElement>(null);

    // Sync index with history length updates
    useEffect(() => {
        if (history.length > 0) {
            setSelectedVersionIndex(history.length - 1);
        } else {
            setSelectedVersionIndex(-1);
        }
    }, [history.length]);

    // Derived state for the active banner, ensuring we handle out-of-sync selectedVersionIndex
    const activeIndex = (selectedVersionIndex >= 0 && selectedVersionIndex < history.length) 
        ? selectedVersionIndex 
        : (history.length > 0 ? history.length - 1 : -1);
    
    const banner = activeIndex >= 0 ? history[activeIndex] : null;

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (viewMode === 'comparison') {
            const rect = containerRef.current?.getBoundingClientRect();
            if (rect) {
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                setSliderPos(Math.min(Math.max(x, 0), 100));
            }
            return;
        }

        if (!containerRef.current || viewMode === 'code') return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -4;
        const rotateY = ((x - centerX) / centerX) * 4;

        setRotate({ x: rotateX, y: rotateY });
        setGlare({ x: (x / rect.width) * 100, y: (y / rect.height) * 100, opacity: 1 });
    };

    const handleMouseLeave = () => {
        setRotate({ x: 0, y: 0 });
        setGlare(prev => ({ ...prev, opacity: 0 }));
    };

    const getExportOptions = () => ({
        quality: 1,
        pixelRatio: 3,
        backgroundColor: '#000000',
        cacheBust: true,
        filter: (node: HTMLElement) => node.tagName !== 'LINK' || node.getAttribute('rel') !== 'stylesheet'
    });

    const exportAsPng = async () => {
        if (!bannerRef.current || !banner) return;
        setIsExporting(true);
        setExportType('PNG');
        try {
            const dataUrl = await htmlToImage.toPng(bannerRef.current, getExportOptions());
            const link = document.createElement('a');
            link.download = `ACE_Campaign_v${banner.round}.png`;
            link.href = dataUrl;
            link.click();
        } finally {
            setIsExporting(false);
            setExportType(null);
        }
    };

    const exportAsSvg = async () => {
        if (!bannerRef.current || !banner) return;
        setIsExporting(true);
        setExportType('SVG');
        try {
            const dataUrl = await htmlToImage.toSvg(bannerRef.current, getExportOptions());
            const link = document.createElement('a');
            link.download = `ACE_Campaign_v${banner.round}.svg`;
            link.href = dataUrl;
            link.click();
        } finally {
            setIsExporting(false);
            setExportType(null);
        }
    };

    const exportAsPdf = async () => {
        if (!bannerRef.current || !banner) return;
        setIsExporting(true);
        setExportType('PDF');
        try {
            const width = bannerRef.current.offsetWidth;
            const height = bannerRef.current.offsetHeight;
            const dataUrl = await htmlToImage.toPng(bannerRef.current, { ...getExportOptions(), pixelRatio: 2 });
            const pdf = new jsPDF({ orientation: width > height ? 'l' : 'p', unit: 'px', format: [width, height] });
            pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
            pdf.save(`ACE_Campaign_v${banner.round}.pdf`);
        } finally {
            setIsExporting(false);
            setExportType(null);
        }
    };

    const renderBannerContent = (data: BannerData | null) => {
      if (!data) return '';
      return data.html;
    };

    if (!banner && abVariants.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-neutral-600 space-y-6 opacity-60">
                <div className="w-24 h-24 border border-dashed border-neutral-700 rounded-lg flex items-center justify-center">
                     <ImageIcon className="text-neutral-700" size={32} />
                </div>
                <div className="text-center">
                     <p className="font-mono text-sm uppercase tracking-widest text-neutral-500">Neural Viewport Idle</p>
                </div>
            </div>
        );
    }

    if (abVariants.length > 0 && history.length === 0) {
        return (
            <div className="w-full max-w-6xl grid grid-cols-2 gap-8 animate-fade-in">
                {abVariants.map((variant, i) => (
                    <div key={i} className="flex flex-col gap-4">
                        <div className="flex justify-between items-center px-4">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">{variant.variantLabel}</span>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 aspect-video shadow-2xl">
                             <div className="absolute inset-0" dangerouslySetInnerHTML={{ __html: renderBannerContent(variant) }} />
                        </div>
                    </div>
                ))}
                
                {isGenerating && abVariants.length === 1 && (
                     <div className="flex flex-col gap-4 opacity-50 animate-pulse">
                        <div className="flex justify-between items-center px-4">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-600">Variant B (Synthesizing...)</span>
                        </div>
                        <div className="relative rounded-2xl overflow-hidden border border-dashed border-neutral-800 bg-neutral-950 aspect-video shadow-none flex items-center justify-center">
                             <div className="flex flex-col items-center gap-2">
                                <Loader2 className="animate-spin text-neutral-700" size={32} />
                                <span className="text-[10px] text-neutral-700 font-mono tracking-widest">AWAITING NEURAL OUTPUT</span>
                             </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="relative w-full max-w-5xl flex flex-col gap-6 perspective-[2000px]">
            <div className="flex justify-between items-center bg-neutral-900/95 backdrop-blur-2xl p-3 rounded-xl border border-neutral-800 shadow-2xl relative z-20">
                <div className="flex gap-3">
                    {history.map((h, idx) => (
                        <button
                            key={idx}
                            onClick={() => setSelectedVersionIndex(idx)}
                            className={`px-4 py-1.5 text-xs font-mono rounded-lg transition-all border flex items-center gap-2 ${
                                activeIndex === idx 
                                ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)]' 
                                : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                            }`}
                        >
                            v{idx + 1}.0
                        </button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <div className="flex bg-neutral-800 border border-neutral-700 rounded-lg p-0.5">
                        <button 
                            onClick={() => setViewMode('preview')}
                            className={`px-3 py-1 text-xs rounded-md transition-all ${viewMode === 'preview' ? 'bg-neutral-700 text-white shadow-sm' : 'text-neutral-400 hover:text-white'}`}
                        >
                            <Eye size={14} />
                        </button>
                        <button 
                            onClick={() => setViewMode('code')}
                            className={`px-3 py-1 text-xs rounded-md transition-all ${viewMode === 'code' ? 'bg-neutral-700 text-white shadow-sm' : 'text-neutral-400 hover:text-white'}`}
                        >
                            <Code size={14} />
                        </button>
                        {history.length > 1 && (
                            <button 
                                onClick={() => setViewMode('comparison')}
                                className={`px-3 py-1 text-xs rounded-md transition-all ${viewMode === 'comparison' ? 'bg-neutral-700 text-white shadow-sm' : 'text-neutral-400 hover:text-white'}`}
                            >
                                <ArrowLeftRight size={14} />
                            </button>
                        )}
                    </div>
                    
                    <div className="flex bg-neutral-800 border border-neutral-700 rounded-lg overflow-hidden">
                        <button onClick={exportAsPng} className="px-3 py-1.5 text-[10px] font-bold text-emerald-400 hover:bg-neutral-700 transition-all">PNG</button>
                        <button onClick={exportAsSvg} className="px-3 py-1.5 text-[10px] font-bold text-blue-400 hover:bg-neutral-700 border-l border-neutral-700 transition-all">SVG</button>
                        <button onClick={exportAsPdf} className="px-3 py-1.5 text-[10px] font-bold text-red-400 hover:bg-neutral-700 border-l border-neutral-700 transition-all">PDF</button>
                    </div>
                </div>
            </div>

            <div 
                ref={containerRef}
                className="relative w-full"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{ transformStyle: 'preserve-3d' }}
            >
                {(isAnalyzing || isExporting) && (
                    <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center rounded-2xl border-4 border-red-500/20 backdrop-blur-[2px]">
                        <div className="absolute top-0 left-0 w-full h-[3px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-scan"></div>
                    </div>
                )}

                <div 
                    className={`relative rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 transform-style-preserve-3d bg-black border border-neutral-800`}
                    style={{ transform: viewMode === 'preview' ? `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)` : 'none' }}
                >
                    {viewMode === 'comparison' && history.length > 0 ? (
                        <div className="comparison-slider w-full h-full min-h-[500px]">
                            <div className="absolute inset-0" dangerouslySetInnerHTML={{ __html: renderBannerContent(history[history.length - 1]) }} />
                            <div 
                                className="absolute inset-0 z-10 border-r-2 border-white/20" 
                                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                                dangerouslySetInnerHTML={{ __html: renderBannerContent(history[0]) }}
                            />
                            <div className="comparison-handle" style={{ left: `${sliderPos}%` }} />
                            <div className="absolute top-4 left-4 z-20 bg-black/60 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest text-neutral-400">Initial Draft</div>
                            <div className="absolute top-4 right-4 z-20 bg-blue-600/60 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest text-white">Evolved Draft</div>
                        </div>
                    ) : viewMode === 'code' ? (
                        <div className="w-full h-[550px] overflow-auto custom-scrollbar p-6 text-[13px] font-mono leading-relaxed text-blue-100/80">
                            <pre>{banner?.html}</pre>
                        </div>
                    ) : (
                        <div ref={bannerRef} className="w-full min-h-[500px] animate-fade-in" dangerouslySetInnerHTML={{ __html: renderBannerContent(banner) }} />
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-neutral-900/40 border border-neutral-800/60 p-5 rounded-2xl flex gap-4 items-start backdrop-blur-md">
                    <ShieldCheck size={22} className="text-blue-500 mt-1 shrink-0" />
                    <div>
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest block mb-2">Neural Rationale</span>
                        <p className="text-sm text-neutral-300 leading-relaxed opacity-90">{banner?.explanation}</p>
                    </div>
                </div>
                <div className="bg-neutral-900/40 border border-neutral-800/60 p-5 rounded-2xl flex gap-4 items-start backdrop-blur-md">
                    <ImageIcon size={22} className="text-emerald-500 mt-1 shrink-0" />
                    <div>
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest block mb-2">Synthesis Context</span>
                        <p className="text-sm text-neutral-300 leading-relaxed font-mono italic opacity-70">
                            {`Static Concept: "${banner?.imagePrompt || 'Pending'}"`}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};
