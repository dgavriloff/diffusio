import { Server, Socket } from 'socket.io';
import { createRoom, joinRoom, getRoom, removePlayer, reconnectPlayer, getPublicRooms, rooms } from './gameState';
import { GameConfig, GameState } from './types';
import { generateImage } from './gemini';

// Expanded Word List
const TARGET_WORDS = [
    // Animals
    "ELEPHANT", "GIRAFFE", "PENGUIN", "LION", "TIGER", "ZEBRA", "KANGAROO", "KOALA", "PANDA", "SLOTH",
    "OCTOPUS", "DOLPHIN", "SHARK", "WHALE", "EAGLE", "OWL", "PARROT", "FLAMINGO", "PEACOCK", "CHAMELEON",
    "DRAGON", "UNICORN", "PHOENIX", "GRIFFIN", "MERMAID", "WEREWOLF", "VAMPIRE", "ALIEN", "ROBOT", "DINOSAUR",

    // Objects
    "TELESCOPE", "MICROSCOPE", "COMPASS", "ANCHOR", "LIGHTHOUSE", "WINDMILL", "CASTLE", "PYRAMID", "SPHINX",
    "SKYSCRAPER", "BRIDGE", "TUNNEL", "SUBMARINE", "SPACESHIP", "SATELLITE", "ROCKET", "AIRPLANE", "HELICOPTER",
    "TRAIN", "BICYCLE", "SKATEBOARD", "ROLLERCOASTER", "FERRIS WHEEL", "CAROUSEL", "JUKEBOX", "ARCADE MACHINE",
    "TYPEWRITER", "CAMERA", "PROJECTOR", "GRAMOPHONE", "RADIO", "TELEVISION", "COMPUTER", "SMARTPHONE", "TABLET",

    // Nature
    "VOLCANO", "TORNADO", "HURRICANE", "TSUNAMI", "EARTHQUAKE", "AVALANCHE", "BLIZZARD", "SANDSTORM", "RAINBOW",
    "AURORA", "ECLIPSE", "METEOR", "COMET", "ASTEROID", "GALAXY", "NEBULA", "BLACK HOLE", "SUPERNOVA", "PLANET",
    "MOON", "SUN", "STAR", "CLOUD", "LIGHTNING", "THUNDER", "RAIN", "SNOW", "HAIL", "FOG", "MIST",

    // Places
    "BEACH", "DESERT", "FOREST", "JUNGLE", "MOUNTAIN", "CANYON", "CAVE", "ISLAND", "SWAMP", "TUNDRA",
    "CITY", "VILLAGE", "FARM", "PARK", "ZOO", "MUSEUM", "LIBRARY", "SCHOOL", "HOSPITAL", "STADIUM",
    "THEATER", "CINEMA", "RESTAURANT", "CAFE", "BAKERY", "MARKET", "MALL", "AIRPORT", "STATION", "HARBOR",

    // Concepts/Abstract
    "TIME", "SPACE", "GRAVITY", "ENERGY", "LIGHT", "SOUND", "MUSIC", "ART", "SCIENCE", "MAGIC",
    "DREAM", "NIGHTMARE", "MEMORY", "IDEA", "THOUGHT", "EMOTION", "LOVE", "HATE", "FEAR", "JOY",
    "SADNESS", "ANGER", "SURPRISE", "DISGUST", "TRUST", "ANTICIPATION", "CONFUSION", "CURIOSITY", "BOREDOM", "EXCITEMENT"
];

// Helper to map socket to user
const socketUserMap: Record<string, string> = {};

export const setupSocketHandlers = (io: Server) => {
    io.on('connection', (socket: Socket) => {
        console.log('User connected:', socket.id);

        socket.on('register_user', (userId: string) => {
            socketUserMap[socket.id] = userId;
        });

        socket.on('create_room', ({ playerName, config, userId }: { playerName: string; config?: GameConfig; userId: string }) => {
            const defaultConfig: GameConfig = {
                promptTime: 60,
                guessTime: 60,
                isPrivate: false,
                minPlayers: 3,
            };
            const finalConfig = config || defaultConfig;
            const room = createRoom(userId, playerName, finalConfig);
            socket.join(room.id);
            socket.join(userId); // Join personal room

            // Map socket to user
            socketUserMap[socket.id] = userId;

            socket.emit('room_created', room.state);
            console.log(`Room ${room.id} created by ${playerName} (${userId})`);
        });

        socket.on('join_room', ({ roomId, playerName, userId }: { roomId: string; playerName: string; userId: string }) => {
            const room = joinRoom(roomId, userId, playerName);
            if (room) {
                socket.join(roomId);
                socket.join(userId);

                // Map socket to user
                socketUserMap[socket.id] = userId;

                io.to(roomId).emit('state_update', room.state);
                console.log(`${playerName} (${userId}) joined room ${roomId}`);
            } else {
                socket.emit('error', 'Room not found or game already started');
            }
        });

        socket.on('reconnect_game', ({ roomId, userId }: { roomId: string; userId: string }) => {
            const room = reconnectPlayer(roomId, userId);
            if (room) {
                socket.join(roomId);
                socket.join(userId);

                // Map socket to user
                socketUserMap[socket.id] = userId;

                socket.emit('state_update', room.state);
                console.log(`User ${userId} reconnected to room ${roomId}`);
            } else {
                socket.emit('error', 'Could not reconnect to room');
            }
        });

        socket.on('get_public_rooms', () => {
            const publicRooms = getPublicRooms();
            socket.emit('public_rooms_list', publicRooms.map(r => ({
                id: r.id,
                host: r.state.players.find(p => p.isHost)?.name || 'Unknown',
                players: r.state.players.length,
                status: r.state.status
            })));
        });

        socket.on('start_game', ({ roomId, userId }: { roomId: string; userId: string }) => {
            const room = getRoom(roomId);
            const player = room?.state.players.find(p => p.id === userId);
            if (room && player?.isHost) {
                if (room.state.players.length < room.state.config.minPlayers) {
                    socket.emit('error', `Need at least ${room.state.config.minPlayers} players to start`);
                    return;
                }
                startGame(io, roomId);
            }
        });

        socket.on('submit_prompt', async ({ roomId, prompt, userId }: { roomId: string; prompt: string; userId: string }) => {
            const room = getRoom(roomId);
            if (!room) return;

            // Validate target word
            const targetWord = room.state.targetWord;
            if (!targetWord || !prompt.toUpperCase().includes(targetWord)) {
                socket.emit('error', `Prompt must include the word "${targetWord}"`);
                return;
            }

            room.state.prompt = prompt;
            room.state.status = 'GENERATING';
            io.to(roomId).emit('state_update', room.state);

            // Generate Image with Gemini
            try {
                const result = await generateImage(prompt);
                if (result.imageUrl) {
                    room.state.currentImage = result.imageUrl;
                    startGuessingPhase(io, roomId);
                } else {
                    socket.emit('error', 'Failed to generate image (No image returned)');
                    room.state.status = 'PROMPTING'; // Revert state? Or skip?
                    io.to(roomId).emit('state_update', room.state);
                }
            } catch (error) {
                console.error("Generation failed:", error);
                socket.emit('error', 'Failed to generate image');
                room.state.status = 'PROMPTING';
                io.to(roomId).emit('state_update', room.state);
            }
        });

        socket.on('submit_guess', ({ roomId, guess, userId }: { roomId: string; guess: string; userId: string }) => {
            const room = getRoom(roomId);
            if (!room) return;

            const player = room.state.players.find(p => p.id === userId);
            if (!player) return;

            // Determine if this is a valid guess attempt or just chat
            let isGuess = false;
            if (room.state.status === 'GUESSING' && player.isPlaying) {
                const isPrompter = room.state.prompterId === userId;
                const hasGuessed = room.state.correctGuessers.includes(userId);

                // Only non-prompters who haven't guessed yet can make a guess
                if (!isPrompter && !hasGuessed) {
                    isGuess = true;
                }
            }

            if (isGuess && room.state.targetWord && guess.toUpperCase() === room.state.targetWord) {
                // Correct guess
                const points = Math.max(100 - (room.state.correctGuessers.length * 20), 10);
                player.score += points;
                room.state.correctGuessers.push(userId);

                // Prompter gets points too
                const prompter = room.state.players.find(p => p.id === room.state.prompterId);
                if (prompter) prompter.score += 20;

                // System message
                room.state.messages.push({
                    id: crypto.randomUUID(),
                    sender: 'SYSTEM',
                    text: `${player.name} guessed the word! +${points} pts`,
                    isSystem: true
                });

                // Check if everyone guessed (except prompter)
                const activePlayers = room.state.players.filter(p => p.isPlaying);
                if (room.state.correctGuessers.length >= activePlayers.length - 1) {
                    endRound(io, roomId);
                } else {
                    io.to(roomId).emit('state_update', room.state);
                }
            } else {
                // Incorrect guess OR just chat - add to chat log
                room.state.messages.push({
                    id: crypto.randomUUID(),
                    sender: player.name,
                    text: guess,
                    isSystem: false
                });
                io.to(roomId).emit('state_update', room.state);
            }
        });

        socket.on('end_game', ({ roomId, userId }: { roomId: string; userId: string }) => {
            const room = getRoom(roomId);
            const player = room?.state.players.find(p => p.id === userId);
            if (room && player?.isHost) {
                io.to(roomId).emit('game_ended');
                delete rooms[roomId];
                console.log(`Room ${roomId} ended by host ${userId}`);
            }
        });

        socket.on('leave_game', ({ roomId, userId }: { roomId: string; userId: string }) => {
            removePlayer(userId, io, true); // Immediate removal
            console.log(`User ${userId} left room ${roomId}`);
        });

        socket.on('disconnect', () => {
            const userId = socketUserMap[socket.id];
            if (userId) {
                const roomId = removePlayer(userId, io);
                if (roomId) {
                    const room = getRoom(roomId);
                    if (room) {
                        io.to(roomId).emit('state_update', room.state);
                    }
                }
                delete socketUserMap[socket.id];
            }
            console.log('User disconnected:', socket.id);
        });
    });
};

const startGame = (io: Server, roomId: string) => {
    const room = getRoom(roomId);
    if (!room) return;

    room.state.currentRound = 1;
    startRound(io, roomId);
};

const startRound = (io: Server, roomId: string) => {
    const room = getRoom(roomId);
    if (!room) return;

    // Set all connected players to playing
    room.state.players.forEach(p => {
        if (p.connected) p.isPlaying = true;
    });

    // Pick prompter (rotate)
    const prompterIndex = (room.state.currentRound - 1) % room.state.players.length;
    const prompter = room.state.players[prompterIndex];
    room.state.prompterId = prompter.id;

    // Pick word
    room.state.targetWord = TARGET_WORDS[Math.floor(Math.random() * TARGET_WORDS.length)];
    room.state.currentImage = null;
    room.state.prompt = null;
    room.state.winnerId = null;
    room.state.correctGuessers = [];
    room.state.messages = []; // Clear chat each round

    // Start Prompting Phase
    room.state.status = 'PROMPTING';
    room.state.timer = room.state.config.promptTime;

    io.to(roomId).emit('state_update', room.state);

    // Start Timer
    if (room.timerInterval) clearInterval(room.timerInterval);
    room.timerInterval = setInterval(() => {
        room.state.timer--;
        io.to(roomId).emit('timer_update', room.state.timer);

        if (room.state.timer <= 0) {
            if (room.state.status === 'PROMPTING') {
                // Time ran out for prompting - Penalty
                const prompter = room.state.players.find(p => p.id === room.state.prompterId);
                if (prompter) {
                    prompter.score -= 50;
                    room.state.messages.push({
                        id: crypto.randomUUID(),
                        sender: 'SYSTEM',
                        text: `Prompter ran out of time! -50 pts`,
                        isSystem: true
                    });
                }
                endRound(io, roomId);
            } else if (room.state.status === 'GUESSING') {
                // Time ran out for guessing
                if (room.state.correctGuessers.length === 0) {
                    const prompter = room.state.players.find(p => p.id === room.state.prompterId);
                    if (prompter) {
                        prompter.score += 50; // Bonus for hiding it well
                        room.state.messages.push({
                            id: crypto.randomUUID(),
                            sender: 'SYSTEM',
                            text: `No one guessed it! Prompter +50 pts`,
                            isSystem: true
                        });
                    }
                }
                endRound(io, roomId);
            }
        }
    }, 1000);
};

const startGuessingPhase = (io: Server, roomId: string) => {
    const room = getRoom(roomId);
    if (!room) return;

    room.state.status = 'GUESSING';
    room.state.timer = room.state.config.guessTime;
    io.to(roomId).emit('state_update', room.state);
};

const endRound = (io: Server, roomId: string) => {
    const room = getRoom(roomId);
    if (!room) return;

    if (room.timerInterval) clearInterval(room.timerInterval);
    room.timerInterval = null;

    room.state.status = 'ROUND_END';
    io.to(roomId).emit('state_update', room.state);

    // Next round after 5 seconds
    setTimeout(() => {
        room.state.currentRound++;
        startRound(io, roomId);
    }, 5000);
};
