import React, { useState } from 'react';
import { Socket } from 'socket.io-client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { Modal } from '../components/Modal';
import type { GameState } from '../types';

interface GameRoomProps {
    gameState: GameState;
    socket: Socket;
    playerId: string;
}

export const GameRoom: React.FC<GameRoomProps> = ({ gameState, socket, playerId }) => {
    const player = gameState.players.find(p => p.id === playerId);
    const isHost = player?.isHost;
    const isPrompter = gameState.prompterId === playerId;
    const isPlaying = player?.isPlaying ?? false;

    const [showEndGameModal, setShowEndGameModal] = useState(false);
    const [showLeaveGameModal, setShowLeaveGameModal] = useState(false);

    const handleEndGame = () => {
        socket.emit('end_game', { roomId: gameState.roomId, userId: playerId });
        setShowEndGameModal(false);
    };

    const handleLeaveGame = () => {
        socket.emit('leave_game', { roomId: gameState.roomId, userId: playerId });
        localStorage.removeItem('diffusio_room_id');
        window.location.reload();
    };

    return (
        <div className="min-h-screen bg-neo-white p-4 flex flex-col">
            {/* Header / Scoreboard Strip */}
            <header className="flex justify-between items-center mb-6 border-b-2 border-neo-black pb-4">
                <div className="font-black text-xl">ROOM: {gameState.roomId}</div>
                <div className="font-bold text-xl">ROUND {gameState.currentRound}</div>
                <div className="flex items-center gap-4">
                    <div className="font-black text-xl text-neo-pink">TIMER: {gameState.timer}s</div>
                    {isHost ? (
                        <Button variant="danger" size="sm" onClick={() => setShowEndGameModal(true)}>
                            END GAME
                        </Button>
                    ) : (
                        <Button variant="secondary" size="sm" onClick={() => setShowLeaveGameModal(true)}>
                            LEAVE
                        </Button>
                    )}
                </div>
            </header>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-6 h-[calc(100vh-140px)]">
                {/* Player List - Left Column */}
                <div className="md:col-span-1 overflow-y-auto">
                    <div className="space-y-4">
                        {gameState.players.map(player => (
                            <Card key={player.id} className={`flex justify-between items-center ${player.id === gameState.prompterId ? 'bg-neo-yellow' : ''}`}>
                                <div>
                                    <div className="font-bold">{player.name} {player.id === playerId && '(YOU)'}</div>
                                    <div className="text-sm font-bold">{player.score} PTS</div>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    {player.isHost && <span className="text-xs bg-neo-black text-neo-white px-2 py-1 font-bold">HOST</span>}
                                    {player.id === gameState.prompterId && <span className="text-xs border-2 border-neo-black px-2 py-1 font-bold">PROMPTER</span>}
                                    {!player.isPlaying && gameState.status !== 'LOBBY' && <span className="text-xs bg-gray-300 text-gray-600 px-2 py-1 font-bold">SPECTATOR</span>}
                                    {gameState.correctGuessers.includes(player.id) && <span className="text-xs bg-neo-green text-neo-black px-2 py-1 font-bold">GUESSED</span>}
                                </div>
                            </Card>
                        ))}

                        {gameState.status === 'LOBBY' && isHost && (
                            <Button className="w-full mt-4" onClick={() => socket.emit('start_game', { roomId: gameState.roomId, userId: playerId })}>
                                START GAME
                            </Button>
                        )}

                        {gameState.status === 'LOBBY' && !isHost && (
                            <div className="text-center font-bold animate-pulse mt-4">
                                WAITING FOR HOST...
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Game Area - Center Column */}
                <div className="md:col-span-2 flex flex-col items-center justify-center overflow-y-auto">

                    {/* LOBBY VIEW */}
                    {gameState.status === 'LOBBY' && (
                        <div className="text-center">
                            <div className="flex items-center justify-center gap-2 mt-1 mb-4">
                                <span className="bg-neo-green px-3 py-1 font-bold border-2 border-neo-black text-sm">
                                    INVITE FRIENDS
                                </span>
                                {gameState.players.length < gameState.config.minPlayers && (
                                    <span className="font-bold text-sm animate-pulse">
                                        NEED {gameState.config.minPlayers - gameState.players.length} MORE PLAYERS TO START
                                    </span>
                                )}
                            </div>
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
                            playerId={playerId}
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
                        />
                    )}

                    {/* ROUND END VIEW */}
                    {gameState.status === 'ROUND_END' && (
                        <RoundEndPhase gameState={gameState} />
                    )}

                </div>

                {/* Chat Log - Right Column */}
                <div className="md:col-span-1 flex flex-col h-full overflow-hidden">
                    <ChatLog
                        messages={gameState.messages}
                        playerId={playerId}
                        players={gameState.players}
                        socket={socket}
                        roomId={gameState.roomId}
                        isPlaying={isPlaying}
                    />
                </div>
            </div>

            {/* Modals */}
            <Modal
                isOpen={showEndGameModal}
                title="END GAME?"
                message="Are you sure you want to end the game for everyone?"
                confirmText="END GAME"
                variant="danger"
                onConfirm={handleEndGame}
                onCancel={() => setShowEndGameModal(false)}
            />

            <Modal
                isOpen={showLeaveGameModal}
                title="LEAVE GAME?"
                message="Are you sure you want to leave? You can rejoin later."
                confirmText="LEAVE"
                variant="danger"
                onConfirm={handleLeaveGame}
                onCancel={() => setShowLeaveGameModal(false)}
            />
        </div>
    );
};

interface ChatLogProps {
    messages: GameState['messages'];
    playerId: string;
    players: GameState['players'];
    socket: Socket;
    roomId: string;
    isPlaying: boolean;
}

const ChatLog = ({ messages, playerId, players, socket, roomId, isPlaying }: ChatLogProps) => {
    const bottomRef = React.useRef<HTMLDivElement>(null);
    const [input, setInput] = useState('');

    React.useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        // Logic for guess vs chat is handled on server now
        socket.emit('submit_guess', { roomId, guess: input, userId: playerId });
        setInput('');
    };

    // Only allow typing if playing
    const canType = isPlaying;

    return (
        <Card className="flex-1 flex flex-col p-0 overflow-hidden h-full border-4 border-neo-black shadow-neo max-h-[calc(100vh-180px)]">
            <div className="bg-neo-black text-neo-white p-2 font-bold text-center flex-shrink-0">
                CHAT & GUESS
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50 min-h-0">
                {messages.map(msg => (
                    <div key={msg.id} className={`text-sm ${msg.isSystem ? 'text-center italic text-gray-500 my-2' : ''}`}>
                        {msg.isSystem ? (
                            <span>{msg.text}</span>
                        ) : (
                            <div>
                                <span className="font-bold text-neo-blue">{msg.sender === 'SYSTEM' ? 'SYSTEM' : (msg.sender + (playerId && msg.sender === players.find(p => p.id === playerId)?.name ? ' (YOU)' : ''))}: </span>
                                <span>{msg.text}</span>
                            </div>
                        )}
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>
            <div className="p-2 border-t-2 border-neo-black bg-white flex-shrink-0">
                <form onSubmit={handleSend} className="flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={canType ? "Type here..." : "Wait until next round to guess"}
                        disabled={!canType}
                        className={`flex-1 ${!canType ? 'placeholder:text-gray-500' : ''}`}
                    />
                    <Button type="submit" disabled={!canType} size="sm">
                        SEND
                    </Button>
                </form>
            </div>
        </Card>
    );
};

// Sub-components for phases

const PromptingPhase = ({ isPrompter, targetWord, socket, roomId, playerId }: { isPrompter: boolean, targetWord: string | null, socket: Socket, roomId: string, playerId: string }) => {
    const [prompt, setPrompt] = useState('');
    const isValid = targetWord && prompt.toUpperCase().includes(targetWord);

    const handleSubmit = () => {
        if (!isValid) return;
        socket.emit('submit_prompt', { roomId, prompt, userId: playerId });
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

const GuessingPhase = ({ image, isPrompter }: { image: string | null, isPrompter: boolean }) => {
    return (
        <div className="w-full max-w-4xl flex flex-col items-center gap-6">
            {image && (
                <div className="border-4 border-neo-black shadow-neo p-2 bg-white">
                    <img src={image} alt="AI Generated" className="max-h-[60vh] object-contain" />
                </div>
            )}

            {isPrompter && (
                <div className="text-xl font-bold bg-neo-yellow px-4 py-2 border-2 border-neo-black">
                    SHHH! DON'T REVEAL THE ANSWER!
                </div>
            )}
        </div>
    );
};

const RoundEndPhase = ({ gameState }: { gameState: GameState }) => {
    const winner = gameState.players.find(p => p.id === gameState.winnerId);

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
                        <div className="text-2xl font-bold text-neo-pink">ROUND ENDED</div>
                        <div className="text-xl mt-2">Check scores!</div>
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
