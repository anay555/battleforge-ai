
import React, { useState, useRef, useEffect } from 'react';
import { generateCreativeDraft, analyzeDraft, improveDraft } from './services/geminiService';
import { AgentCard } from './components/AgentCard';
import { BannerPreview } from './components/BannerPreview';
import { BattleLog } from './components/BattleLog';
import { ScoreBoard } from './components/ScoreBoard';
import { BannerData, BattleState, LogEntry, AgentStatus, VisualStyle, CritiqueData } from './types';
import { Play, RotateCcw, ShieldAlert, Sparkles, Terminal, Palette, Trophy, Zap, ChevronRight, MessageSquareCode, Globe, Layers, Split, Info } from 'lucide-react';

const App: React.FC = () => {
  const [topic, setTopic] = useState<string>('Spicy Chole Kulche');
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('Minimalist');
  const [battleState, setBattleState] = useState<BattleState>('IDLE');
  const [round, setRound] = useState<number>(0);
  const [history, setHistory] = useState<BannerData[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const [designScore, setDesignScore] = useState<number>(0);
  const [complianceScore, setComplianceScore] = useState<number>(0);

  const [creativeStatus, setCreativeStatus] = useState<AgentStatus>('IDLE');
  const [adversaryStatus, setAdversaryStatus] = useState<AgentStatus>('IDLE');
  
  const [arbiterFeedback, setArbiterFeedback] = useState<string>('');
  const [tempCritique, setTempCritique] = useState<string[]>([]);
  const [tempHtml, setTempHtml] = useState<string>('');
  const [groundingLinks, setGroundingLinks] = useState<Array<{title: string, uri: string}>>([]);

  const [abVariants, setAbVariants] = useState<BannerData[]>([]);
  const [isGlitching, setIsGlitching] = useState(false);

  const battleRef = useRef<boolean>(false);

  const addLog = (message: string, source: 'SYSTEM' | 'CREATIVE' | 'ADVERSARY', type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setLogs(prev => [...prev, { id: Math.random().toString(), message, source, timestamp: new Date(), type }]);
  };

  const triggerGlitch = () => {
    setIsGlitching(true);
    setTimeout(() => setIsGlitching(false), 2000);
  };

  const handleServiceError = async (error: any, context: string) => {
    console.error(`Error in ${context}:`, error);
    if (error.message === "MODEL_NOT_FOUND") {
      addLog(`API REJECTION: Model or Key not found. Please select a valid paid API key.`, 'SYSTEM', 'error');
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        await aistudio.openSelectKey();
      }
    } else if (error.message && error.message.includes("RATE_LIMIT_EXCEEDED")) {
      addLog(`RATE LIMIT: System overloaded. Aborting battle to protect quota.`, 'SYSTEM', 'error');
    } else {
      addLog(`${context} FAILURE: ${error.message || "Unknown Error"}`, 'SYSTEM', 'error');
    }
  };

  const startBattle = async () => {
    if (!process.env.API_KEY) {
      alert("API Key is missing from environment.");
      return;
    }

    setBattleState('ACTIVE');
    setRound(1);
    setLogs([]);
    setHistory([]);
    setDesignScore(0);
    setComplianceScore(0);
    setArbiterFeedback('');
    setGroundingLinks([]);
    setAbVariants([]);
    battleRef.current = true;

    addLog("INITIALIZING BATTLE PROTOCOL: SEQUENCE START", 'SYSTEM', 'info');
    
    try {
      setCreativeStatus('WORKING');
      addLog("GENESIS-V4: Generating A/B Variants...", 'CREATIVE');
      
      // Generate Variant A
      const variantA = await generateCreativeDraft(topic, visualStyle);
      variantA.variantLabel = 'Variant A';
      if (variantA.imageUrl.includes("placehold")) {
         addLog("GENESIS-V4: Image generation rate limited. Using fallback visual.", 'CREATIVE', 'warning');
      }
      setAbVariants([variantA]); // UPDATE STATE IMMEDIATELY
      
      addLog("GENESIS-V4: Variant A Synthesized. Starting Variant B...", 'CREATIVE', 'info');
      
      // Wait 2 seconds (reduced from 4s due to robust fallbacks)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate Variant B
      const variantB = await generateCreativeDraft(topic, visualStyle);
      variantB.variantLabel = 'Variant B';
      setAbVariants([variantA, variantB]); // UPDATE STATE WITH BOTH
      
      setCreativeStatus('IDLE');
      addLog("GENESIS-V4: A/B candidates synthesized.", 'CREATIVE', 'success');

      setBattleState('AB_JUDGING');
      setAdversaryStatus('WORKING');
      addLog("NEMESIS-ZERO: Executing Stress Test on both variants...", 'ADVERSARY');
      
      const analysisA = await analyzeDraft(variantA.html, topic, visualStyle);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Stagger analysis
      const analysisB = await analyzeDraft(variantB.html, topic, visualStyle);

      const winnerIdx = analysisA.scores.design + analysisA.scores.compliance >= analysisB.scores.design + analysisB.scores.compliance ? 0 : 1;
      const winner = (winnerIdx === 0 ? variantA : variantB);
      const winnerAnalysis = winnerIdx === 0 ? analysisA : analysisB;

      addLog(`NEMESIS-ZERO: Stress Test complete. Winner: Variant ${winnerIdx === 0 ? 'A' : 'B'}.`, 'ADVERSARY', 'info');
      
      if (winnerAnalysis.scores.compliance < 60) {
          triggerGlitch();
          addLog("NEMESIS-ZERO: CRITICAL VULNERABILITY DETECTED!", 'ADVERSARY', 'error');
      }

      setDesignScore(winnerAnalysis.scores.design);
      setComplianceScore(winnerAnalysis.scores.compliance);
      setTempCritique(winnerAnalysis.issues);
      setTempHtml(winner.html);
      setHistory([winner]);
      
      if (winnerAnalysis.groundingSources) setGroundingLinks(winnerAnalysis.groundingSources);

      setAdversaryStatus('IDLE');
      setBattleState('AWAITING_INTERVENTION');
      addLog("BATTLE PAUSED: Human Intervention Required.", 'SYSTEM', 'warning');
      
    } catch (error: any) {
      await handleServiceError(error, "INITIALIZATION");
      setBattleState('IDLE');
      battleRef.current = false;
    }
  };

  const resumeBattle = async () => {
    if (battleState !== 'AWAITING_INTERVENTION') return;
    
    setBattleState('ACTIVE');
    setRound(2);
    
    if (arbiterFeedback) {
        addLog("ARBITER DIRECTIVE RECEIVED: '" + arbiterFeedback + "'", 'SYSTEM', 'info');
    }

    try {
      setCreativeStatus('WORKING');
      addLog("GENESIS-V4: Evoluting final draft...", 'CREATIVE');
      const improvedDraft = await improveDraft(tempHtml, tempCritique, topic, visualStyle, arbiterFeedback);
      setHistory(prev => [...prev, improvedDraft]);
      setCreativeStatus('IDLE');

      setAdversaryStatus('WORKING');
      addLog("NEMESIS-ZERO: Final integrity scan...", 'ADVERSARY');
      const analysis2 = await analyzeDraft(improvedDraft.html, topic, visualStyle);
      setDesignScore(analysis2.scores.design);
      setComplianceScore(analysis2.scores.compliance);
      setAdversaryStatus('IDLE');

      addLog("EVOLUTION COMPLETE. PROTOCOL FINISHED.", 'SYSTEM', 'success');
      setBattleState('FINISHED');
    } catch (error: any) {
        await handleServiceError(error, "EVOLUTION");
        setBattleState('FINISHED');
    }
  };

  const resetBattle = () => {
    setBattleState('IDLE');
    setRound(0);
    setHistory([]);
    setLogs([]);
    setCreativeStatus('IDLE');
    setAdversaryStatus('IDLE');
    setDesignScore(0);
    setComplianceScore(0);
    setGroundingLinks([]);
    setAbVariants([]);
    battleRef.current = false;
  };

  const styles: VisualStyle[] = ['Minimalist', 'Vibrant', 'Luxury', 'Playful', 'Corporate', 'Brutalist'];

  return (
    <div className={`min-h-screen bg-[#050505] text-white overflow-hidden flex flex-col font-sans transition-all duration-300 ${isGlitching ? 'glitch-active' : ''}`}>
      {isGlitching && <div className="glitch-overlay" />}
      
      <header className="border-b border-neutral-800 bg-neutral-900/60 backdrop-blur-md p-4 flex justify-between items-center z-50 sticky top-0">
        <div className="flex items-center gap-4">
          <div className="relative">
             <div className="absolute inset-0 bg-blue-600 blur opacity-40"></div>
             <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-2.5 rounded-xl border border-blue-400/30 relative z-10 shadow-lg">
                <Terminal size={22} className="text-white" />
             </div>
          </div>
          <div>
            <h1 className={`text-xl font-black tracking-tight uppercase ${isGlitching ? 'animate-pulse text-red-500' : ''}`}>
                Adversarial <span className="text-neutral-500 mx-1">/</span> Evolution
            </h1>
            <div className="flex items-center gap-2">
                <p className="text-[10px] text-blue-400/80 font-mono tracking-widest uppercase">
                    v5.6 (Stable)
                </p>
            </div>
          </div>
        </div>

        {(battleState !== 'IDLE' || history.length > 0) && (
             <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:block">
                 <ScoreBoard designScore={designScore} complianceScore={complianceScore} />
             </div>
        )}
        
        <div className="flex items-center gap-4">
            {battleState === 'IDLE' ? (
                 <div className="flex gap-3 items-center bg-neutral-900 border border-neutral-800 p-1.5 rounded-xl">
                    <select 
                        value={visualStyle}
                        onChange={(e) => setVisualStyle(e.target.value as VisualStyle)}
                        className="bg-neutral-950 border border-neutral-800 text-neutral-300 rounded-lg pl-3 pr-8 py-2 text-sm appearance-none outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                    >
                        {styles.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <div className="h-6 w-px bg-neutral-800"></div>
                    <input 
                        type="text" 
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="bg-transparent text-white px-2 py-1 text-sm w-48 focus:outline-none placeholder-neutral-600 font-mono"
                        placeholder="Neural Target..."
                    />
                    <button 
                        onClick={startBattle}
                        disabled={!topic}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all disabled:opacity-50 shadow-lg"
                    >
                        <Layers size={14} /> Parallel Initiate
                    </button>
                 </div>
            ) : (
              <div className="flex gap-2">
                <button 
                    onClick={resetBattle}
                    className="bg-red-500/10 hover:bg-red-500/20 border border-red-900/50 text-red-500 px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all"
                >
                    <RotateCcw size={14} /> Abort
                </button>
              </div>
            )}
        </div>
      </header>

      <main className="flex-1 flex relative overflow-hidden">
        <div className="w-[300px] border-r border-neutral-800 bg-[#080808] p-4 flex flex-col gap-4 relative z-10">
            <AgentCard 
                name="GENESIS-V4" 
                role="Synthesis Engine" 
                status={creativeStatus} 
                color="blue"
                icon={<Sparkles size={20} />}
                description="Parallel variant synthesis and multi-candidate evolution."
            />

            {battleState === 'AB_JUDGING' && (
                <div className="mt-4 p-4 border border-blue-500/30 bg-blue-500/5 rounded-xl animate-fade-in-up">
                    <div className="flex items-center gap-2 mb-2">
                        <Split size={14} className="text-blue-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">A/B Testing Active</span>
                    </div>
                    <div className="space-y-2">
                        <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 animate-[shimmer_2s_infinite_linear]" style={{ width: '100%' }}></div>
                        </div>
                        <p className="text-[10px] text-neutral-500 font-mono">Running parallel stress tests...</p>
                    </div>
                </div>
            )}
        </div>

        <div className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(rgba(20,20,20,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(20,20,20,0.5)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none opacity-50"></div>
            
            <div className="flex-1 flex items-center justify-center p-8 z-10 relative overflow-auto custom-scrollbar">
                <BannerPreview 
                    history={history} 
                    isAnalyzing={adversaryStatus === 'WORKING'} 
                    abVariants={abVariants} 
                    isGenerating={creativeStatus === 'WORKING'}
                />
            </div>

            {battleState === 'AWAITING_INTERVENTION' && (
                <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end p-8 animate-fade-in">
                    <div className="w-full max-w-2xl mx-auto bg-neutral-900 border-2 border-yellow-500/50 rounded-2xl p-6 shadow-[0_0_50px_rgba(234,179,8,0.2)] animate-fade-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-yellow-500/20 rounded-lg">
                                <Zap className="text-yellow-500" size={20} fill="currentColor" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black tracking-tight uppercase">Divine Intervention</h3>
                                <p className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">Targeting selected A/B winner</p>
                            </div>
                        </div>
                        
                        <div className="relative group mb-6">
                            <div className="absolute -inset-1 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
                            <textarea 
                                value={arbiterFeedback}
                                onChange={(e) => setArbiterFeedback(e.target.value)}
                                placeholder="Enter Universal Directives for evolution..."
                                className="w-full h-24 bg-neutral-950 border border-neutral-800 rounded-xl p-4 text-sm font-mono focus:outline-none focus:border-yellow-500/50 transition-all relative z-10 placeholder:text-neutral-700"
                            />
                        </div>

                        <div className="flex justify-between items-center">
                            <p className="text-[10px] font-mono text-neutral-500 max-w-[60%]">
                                Your input overrides standard AI heuristics for the final evolution loop.
                            </p>
                            <button 
                                onClick={resumeBattle}
                                className="bg-yellow-500 hover:bg-yellow-400 text-black px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 transition-all shadow-xl hover:shadow-yellow-500/20"
                            >
                                Resume Evolution <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="h-48 border-t border-neutral-800 bg-[#020202] p-4 z-20">
                <BattleLog logs={logs} />
            </div>
        </div>

        <div className="w-[300px] border-l border-neutral-800 bg-[#080808] p-4 flex flex-col gap-4 relative z-10">
             <AgentCard 
                name="NEMESIS-ZERO" 
                role="Audit Logic" 
                status={adversaryStatus} 
                color="red"
                icon={<ShieldAlert size={20} />}
                description="Parallel stress testing and critical vulnerability detection."
            />
            
            {groundingLinks.length > 0 && (
                <div className="mt-auto border-t border-neutral-800 pt-4 animate-fade-in">
                    <div className="flex items-center gap-2 mb-3">
                        <Globe size={14} className="text-emerald-500" />
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Neural Verification</span>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                        {groundingLinks.map((link, i) => (
                            <a 
                                key={i} 
                                href={link.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="block p-2 bg-neutral-900 border border-neutral-800 rounded text-[10px] hover:bg-neutral-800 transition-colors truncate"
                            >
                                <span className="text-neutral-500 block mb-0.5">Source {i+1}</span>
                                <span className="text-emerald-400 font-mono italic">{link.title}</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

export default App;
