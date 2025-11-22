import React, { useState } from 'react';
import { Socket } from 'socket.io-client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import type { GameState } from '../types';

interface GameRoomProps {
    gameState: GameState;
    socket: Socket;
    playerId: string;
}

export const GameRoom: React.FC<GameRoomProps> = ({ gameState, socket, playerId }) => {
    const isHost = gameState.players.find(p => p.id === playerId)?.isHost;
    const isPrompter = gameState.prompterId === playerId;

    return (
        <div className="min-h-screen bg-neo-white p-4 flex flex-col">
            {/* Header / Scoreboard Strip */}
            <header className="flex justify-between items-center mb-6 border-b-2 border-neo-black pb-4">
                <div className="font-black text-xl">ROOM: {gameState.roomId}</div>
                <div className="font-bold text-xl">ROUND {gameState.currentRound}</div>
                <div className="font-black text-xl text-neo-pink">TIMER: {gameState.timer}s</div>
            </header>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Player List */}
                <div className="md:col-span-1 space-y-4">
                    {gameState.players.map(player => (
                        <Card key={player.id} className={`flex justify-between items-center ${player.id === gameState.prompterId ? 'bg-neo-yellow' : ''}`}>
                            <div>
                                <div className="font-bold">{player.name} {player.id === playerId && '(YOU)'}</div>
                                <div className="text-sm font-bold">{player.score} PTS</div>
                            </div>
                            {player.isHost && <span className="text-xs bg-neo-black text-neo-white px-2 py-1 font-bold">HOST</span>}
                            {player.id === gameState.prompterId && <span className="text-xs border-2 border-neo-black px-2 py-1 font-bold">PROMPTER</span>}
                        </Card>
                    ))}

                    {gameState.status === 'LOBBY' && isHost && (
                        <Button className="w-full mt-4" onClick={() => socket.emit('start_game', gameState.roomId)}>
                            START GAME
                        </Button>
                    )}

                    {gameState.status === 'LOBBY' && !isHost && (
                        <div className="text-center font-bold animate-pulse mt-4">
                            WAITING FOR HOST...
                        </div>
                    )}
                </div>

                {/* Main Game Area */}
                <div className="md:col-span-3 flex flex-col items-center justify-center">

                    {/* LOBBY VIEW */}
                    {gameState.status === 'LOBBY' && (
                        <div className="text-center">
                            <h2 className="text-6xl font-black mb-4">LOBBY</h2>
                            <p className="text-xl font-bold">Invite friends with code: {gameState.roomId}</p>
                        </div>
                    )}

                    {/* PROMPTING VIEW */}
                    {gameState.status === 'PROMPTING' && (
                        <PromptingPhase
                            isPrompter={isPrompter}
                            targetWord={gameState.targetWord}
                            socket={socket}
                            roomId={gameState.roomId}
                        />
                    )}

                    {/* GENERATING VIEW */}
                    {gameState.status === 'GENERATING' && (
                        <div className="text-center animate-bounce">
                            <h2 className="text-4xl font-black">GENERATING IMAGE...</h2>
                        </div>
                    )}

                    {/* GUESSING VIEW */}
                    {gameState.status === 'GUESSING' && (
                        <GuessingPhase
                            image={gameState.currentImage}
                            isPrompter={isPrompter}
                            socket={socket}
                            roomId={gameState.roomId}
                        />
                    )}

                    {/* ROUND END VIEW */}
                    {gameState.status === 'ROUND_END' && (
                        <RoundEndPhase gameState={gameState} />
                    )}

                </div>
            </div>
        </div>
    );
};

// Sub-components for phases

const PromptingPhase = ({ isPrompter, targetWord, socket, roomId }: { isPrompter: boolean, targetWord: string | null, socket: Socket, roomId: string }) => {
    const [prompt, setPrompt] = useState('');
    const isValid = targetWord && prompt.toUpperCase().includes(targetWord);

    const handleSubmit = () => {
        if (!isValid) return;
        socket.emit('submit_prompt', { roomId, prompt });
    };

    if (!isPrompter) {
        return (
            <div className="text-center">
                <h2 className="text-4xl font-black mb-4">PROMPTER IS THINKING...</h2>
                <div className="animate-spin w-16 h-16 border-4 border-neo-black border-t-transparent rounded-full mx-auto"></div>
            </div>
        );
    }

    return (
        <Card className="w-full max-w-2xl text-center space-y-6">
            <div>
                <h2 className="text-2xl font-bold mb-2">YOUR TARGET WORD:</h2>
                <div className="text-5xl font-black text-neo-pink uppercase">{targetWord}</div>
            </div>

            <div className="text-left">
                <label className="font-bold block mb-2">ENTER PROMPT (MUST INCLUDE WORD):</label>
                <textarea
                    className="neo-input h-32 resize-none"
                    placeholder={`e.g. A futuristic city with a giant ${targetWord} floating in the sky...`}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                />
            </div>

            <Button
                className="w-full text-xl"
                disabled={!isValid}
                onClick={handleSubmit}
            >
                {isValid ? 'GENERATE IMAGE' : `INCLUDE "${targetWord}" TO UNLOCK`}
            </Button>
        </Card>
    );
};

const GuessingPhase = ({ image, isPrompter, socket, roomId }: { image: string | null, isPrompter: boolean, socket: Socket, roomId: string }) => {
    const [guess, setGuess] = useState('');

    const handleGuess = (e: React.FormEvent) => {
        e.preventDefault();
        if (!guess.trim()) return;
        socket.emit('submit_guess', { roomId, guess });
        setGuess('');
    };

    return (
        <div className="w-full max-w-4xl flex flex-col items-center gap-6">
            {image && (
                <div className="border-4 border-neo-black shadow-neo p-2 bg-white">
                    <img src={image} alt="AI Generated" className="max-h-[60vh] object-contain" />
                </div>
            )}

            {!isPrompter ? (
                <form onSubmit={handleGuess} className="w-full max-w-md flex gap-2">
                    <Input
                        placeholder="TYPE YOUR GUESS..."
                        value={guess}
                        onChange={(e) => setGuess(e.target.value)}
                        autoFocus
                    />
                    <Button type="submit">GUESS</Button>
                </form>
            ) : (
                <div className="text-xl font-bold bg-neo-yellow px-4 py-2 border-2 border-neo-black">
                    SHHH! DON'T REVEAL THE ANSWER!
                </div>
            )}
        </div>
    );
};

const RoundEndPhase = ({ gameState }: { gameState: GameState }) => {
    const winner = gameState.players.find(p => p.id === gameState.winnerId);
    const prompter = gameState.players.find(p => p.id === gameState.prompterId);

    return (
        <Card className="text-center space-y-6 max-w-2xl w-full animate-in zoom-in duration-300">
            <h2 className="text-5xl font-black">ROUND OVER</h2>

            <div className="py-8">
                {gameState.winnerId ? (
                    <div>
                        <div className="text-2xl font-bold text-neo-blue">FOUND BY</div>
                        <div className="text-6xl font-black">{winner?.name}</div>
                        <div className="text-xl mt-2">+100 POINTS</div>
                    </div>
                ) : (
                    <div>
                        <div className="text-2xl font-bold text-neo-pink">HIDDEN SUCCESSFULLY!</div>
                        <div className="text-6xl font-black">{prompter?.name} WINS</div>
                        <div className="text-xl mt-2">+200 POINTS</div>
                    </div>
                )}
            </div>

            <div className="bg-gray-100 p-4 border-2 border-neo-black text-left">
                <div className="font-bold text-sm text-gray-500 uppercase">The Prompt Was:</div>
                <div className="font-bold text-lg italic">"{gameState.prompt}"</div>
            </div>

            <div className="text-sm font-bold animate-pulse">
                NEXT ROUND STARTING SOON...
            </div>
        </Card>
    );
};
