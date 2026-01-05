import React from 'react';
import { AgentStatus } from '../types';
import { Activity, Zap } from 'lucide-react';

interface AgentCardProps {
    name: string;
    role: string;
    status: AgentStatus;
    color: 'blue' | 'red';
    icon: React.ReactNode;
    description: string;
}

export const AgentCard: React.FC<AgentCardProps> = ({ name, role, status, color, icon, description }) => {
    const baseColor = color === 'blue' ? 'border-blue-500 text-blue-400' : 'border-red-500 text-red-400';
    const glowColor = color === 'blue' ? 'shadow-blue-500/20' : 'shadow-red-500/20';
    const bgStatus = status === 'WORKING' 
        ? (color === 'blue' ? 'bg-blue-900/40 border-blue-500' : 'bg-red-900/40 border-red-500') 
        : 'bg-black/40 border-neutral-800';

    return (
        <div className={`border rounded-xl p-5 ${bgStatus} transition-all duration-500 ${status === 'WORKING' ? 'scale-105 shadow-xl ' + glowColor : 'grayscale opacity-80'}`}>
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-lg border ${baseColor} bg-black/50`}>
                    {icon}
                </div>
                <div className="flex items-center gap-2">
                    {status === 'WORKING' && (
                        <span className="flex h-2 w-2">
                            <span className={`animate-ping absolute inline-flex h-2 w-2 rounded-full opacity-75 ${color === 'blue' ? 'bg-blue-400' : 'bg-red-400'}`}></span>
                            <span className={`relative inline-flex rounded-full h-2 w-2 ${color === 'blue' ? 'bg-blue-500' : 'bg-red-500'}`}></span>
                        </span>
                    )}
                    <span className={`font-mono text-xs font-bold ${status === 'WORKING' ? 'text-white' : 'text-neutral-500'}`}>
                        {status}
                    </span>
                </div>
            </div>
            
            <h2 className={`text-2xl font-black tracking-tighter ${status === 'WORKING' ? 'text-white' : 'text-neutral-400'}`}>
                {name}
            </h2>
            <p className="text-sm font-mono text-neutral-500 uppercase tracking-wide mb-4">{role}</p>
            
            <p className="text-xs text-neutral-400 leading-relaxed border-t border-neutral-800 pt-3">
                {description}
            </p>

            {status === 'WORKING' && (
                <div className="mt-4 flex gap-1">
                    <Activity size={16} className={`${color === 'blue' ? 'text-blue-500' : 'text-red-500'} animate-pulse`} />
                    <div className="h-4 flex-1 bg-neutral-900 rounded overflow-hidden relative">
                        <div className={`absolute top-0 left-0 h-full w-1/3 ${color === 'blue' ? 'bg-blue-600' : 'bg-red-600'} animate-[shimmer_1s_infinite_linear]`}></div>
                    </div>
                </div>
            )}
        </div>
    );
};
