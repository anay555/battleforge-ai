
import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface BattleLogProps {
    logs: LogEntry[];
}

export const BattleLog: React.FC<BattleLogProps> = ({ logs }) => {
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    return (
        <div className="h-full flex flex-col font-mono text-xs md:text-sm">
            <h3 className="text-[10px] text-neutral-500 uppercase tracking-[0.2em] mb-3 flex items-center gap-2 border-b border-neutral-800 pb-2">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                System Event Stream
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-1 custom-scrollbar">
                {logs.length === 0 && (
                    <div className="text-neutral-700 italic opacity-50 pl-4 border-l-2 border-neutral-800">
                        // Awaiting initialization protocol...
                    </div>
                )}
                {logs.map((log) => (
                    <div key={log.id} className="group flex gap-3 animate-fade-in hover:bg-white/5 p-1 rounded transition-colors">
                        <span className="text-neutral-600 shrink-0 font-light select-none">
                            {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
                        </span>
                        <div className={`flex-1 break-words ${
                            log.source === 'CREATIVE' ? 'text-blue-400' :
                            log.source === 'ADVERSARY' ? 'text-red-400' :
                            log.type === 'error' ? 'text-red-500 font-bold' :
                            'text-emerald-500 font-semibold'
                        }`}>
                             <span className={`inline-block w-2 h-2 mr-2 rounded-sm ${
                                log.source === 'CREATIVE' ? 'bg-blue-500' :
                                log.source === 'ADVERSARY' ? 'bg-red-500' :
                                'bg-emerald-500'
                            }`}></span>
                            {log.message}
                        </div>
                    </div>
                ))}
                <div ref={endRef} />
            </div>
        </div>
    );
};
