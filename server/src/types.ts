export interface Player {
    id: string;
    name: string;
    score: number;
    isHost: boolean;
    connected: boolean;
    isPlaying: boolean;
}

export type GameStatus = 'LOBBY' | 'PROMPTING' | 'GENERATING' | 'GUESSING' | 'ROUND_END';

export interface ChatMessage {
    id: string;
    sender: string;
    text: string;
    isSystem?: boolean;
}

export interface GameState {
    roomId: string;
    status: GameStatus;
    currentRound: number;
    prompterId: string | null;
    targetWord: string | null;
    currentImage: string | null;
    timer: number;
    winnerId: string | null; // Deprecated in favor of correctGuessers, but kept for compatibility if needed
    players: Player[];
    prompt: string | null;
    config: GameConfig;
    messages: ChatMessage[];
    correctGuessers: string[];
}

export interface GameConfig {
    promptTime: number;
    guessTime: number;
    isPrivate: boolean;
    minPlayers: number;
}

export interface Room {
    id: string;
    state: GameState;
    timerInterval: NodeJS.Timeout | null;
}
