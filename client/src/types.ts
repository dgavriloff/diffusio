export interface Player {
    id: string;
    name: string;
    score: number;
    isHost: boolean;
}

export type GameStatus = 'LOBBY' | 'PROMPTING' | 'GENERATING' | 'GUESSING' | 'ROUND_END';

export interface GameState {
    roomId: string;
    status: GameStatus;
    currentRound: number;
    prompterId: string | null;
    targetWord: string | null;
    currentImage: string | null;
    timer: number;
    winnerId: string | null;
    players: Player[];
    prompt: string | null;
}
