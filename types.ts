
export interface BannerData {
    html: string;
    explanation: string;
    imagePrompt: string;
    imageUrl: string; // Base64 or URL
    round: number;
    timestamp: number;
    variantLabel?: 'Variant A' | 'Variant B';
}

export interface CritiqueData {
    issues: string[];
    passed: boolean;
    scores: {
        design: number; 
        compliance: number;
    };
    groundingSources?: Array<{ title: string; uri: string }>;
}

export type BattleState = 'IDLE' | 'ACTIVE' | 'AWAITING_INTERVENTION' | 'FINISHED' | 'AB_JUDGING';
export type AgentStatus = 'IDLE' | 'WORKING' | 'WAITING';
export type VisualStyle = 'Minimalist' | 'Vibrant' | 'Luxury' | 'Playful' | 'Corporate' | 'Brutalist';

export interface LogEntry {
    id: string;
    source: 'SYSTEM' | 'CREATIVE' | 'ADVERSARY';
    message: string;
    timestamp: Date;
    type?: 'info' | 'success' | 'warning' | 'error';
}
