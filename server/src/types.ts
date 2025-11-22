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
    winnerId: string | null; // ID of the guesser who found it, or NULL if Prompter won
    players: Player[];
    prompt: string | null; // The prompt used (revealed at end)
}

export interface Room {
    id: string;
    state: GameState;
    timerInterval: NodeJS.Timeout | null;
}
