
import React from 'react';

interface ScoreBoardProps {
    designScore: number;
    complianceScore: number;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({ designScore, complianceScore }) => {
    const getScoreColor = (score: number) => {
        if (score < 50) return 'text-red-500 stroke-red-500';
        if (score < 80) return 'text-yellow-500 stroke-yellow-500';
        return 'text-green-500 stroke-green-500';
    };

    const CircularProgress = ({ value, label }: { value: number, label: string }) => {
        const radius = 30;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (value / 100) * circumference;
        const colorClass = getScoreColor(value);

        return (
            <div className="flex flex-col items-center">
                <div className="relative w-20 h-20">
                    {/* Background Circle */}
                    <svg className="w-full h-full transform -rotate-90">
                        <circle
                            className="text-neutral-800"
                            strokeWidth="6"
                            stroke="currentColor"
                            fill="transparent"
                            r={radius}
                            cx="40"
                            cy="40"
                        />
                        {/* Progress Circle */}
                        <circle
                            className={`${colorClass} transition-all duration-1000 ease-out`}
                            strokeWidth="6"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="transparent"
                            r={radius}
                            cx="40"
                            cy="40"
                        />
                    </svg>
                    <div className={`absolute top-0 left-0 w-full h-full flex items-center justify-center font-bold text-lg ${colorClass.split(' ')[0]}`}>
                        {value}
                    </div>
                </div>
                <span className="text-xs font-mono text-neutral-500 uppercase mt-2 tracking-wider">{label}</span>
            </div>
        );
    };

    return (
        <div className="flex gap-8 items-center bg-black/40 p-4 rounded-xl border border-neutral-800 backdrop-blur-sm">
            <CircularProgress value={designScore} label="Aesthetics" />
            <div className="h-12 w-px bg-neutral-800"></div>
            <CircularProgress value={complianceScore} label="Compliance" />
        </div>
    );
};
