import { Server, Socket } from 'socket.io';
import { createRoom, joinRoom, getRoom, removePlayer, rooms } from './gameState';
import { GameState } from './types';
import { generateImage } from './gemini';

// Mock words for now
const TARGET_WORDS = ["BURGER", "PIZZA", "CAT", "DOG", "HOUSE", "TREE", "CAR", "BOAT"];

export const setupSocketHandlers = (io: Server) => {
    io.on('connection', (socket: Socket) => {
        console.log('User connected:', socket.id);

        socket.on('create_room', (playerName: string) => {
            const room = createRoom(socket.id, playerName);
            socket.join(room.id);
            socket.emit('room_created', room.state);
            console.log(`Room ${room.id} created by ${playerName}`);
        });

        socket.on('join_room', ({ roomId, playerName }: { roomId: string; playerName: string }) => {
            const room = joinRoom(roomId, socket.id, playerName);
            if (room) {
                socket.join(roomId);
                io.to(roomId).emit('state_update', room.state);
                console.log(`${playerName} joined room ${roomId}`);
            } else {
                socket.emit('error', 'Room not found or game already started');
            }
        });

        socket.on('start_game', (roomId: string) => {
            const room = getRoom(roomId);
            if (room && room.state.players[0].id === socket.id) {
                startGame(io, roomId);
            }
        });

        socket.on('submit_prompt', async ({ roomId, prompt }: { roomId: string; prompt: string }) => {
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

        socket.on('submit_guess', ({ roomId, guess }: { roomId: string; guess: string }) => {
            const room = getRoom(roomId);
            if (!room || room.state.status !== 'GUESSING') return;

            if (room.state.targetWord && guess.toUpperCase() === room.state.targetWord) {
                // Correct guess
                const guesser = room.state.players.find(p => p.id === socket.id);
                if (guesser) {
                    guesser.score += 100;
                    room.state.winnerId = guesser.id;
                    endRound(io, roomId);
                }
            }
        });

        socket.on('disconnect', () => {
            const roomId = removePlayer(socket.id);
            if (roomId) {
                const room = getRoom(roomId);
                if (room) {
                    io.to(roomId).emit('state_update', room.state);
                }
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

    // Pick prompter (rotate)
    const prompterIndex = (room.state.currentRound - 1) % room.state.players.length;
    const prompter = room.state.players[prompterIndex];
    room.state.prompterId = prompter.id;

    // Pick word
    room.state.targetWord = TARGET_WORDS[Math.floor(Math.random() * TARGET_WORDS.length)];
    room.state.currentImage = null;
    room.state.prompt = null;
    room.state.winnerId = null;

    // Start Prompting Phase
    room.state.status = 'PROMPTING';
    room.state.timer = 45;

    io.to(roomId).emit('state_update', room.state);

    // Start Timer
    if (room.timerInterval) clearInterval(room.timerInterval);
    room.timerInterval = setInterval(() => {
        room.state.timer--;
        io.to(roomId).emit('timer_update', room.state.timer);

        if (room.state.timer <= 0) {
            if (room.state.status === 'PROMPTING') {
                // Time ran out for prompting - skip round or auto-submit? 
                // For now, just end round or force random image. 
                // Let's just end round for simplicity in MVP.
                endRound(io, roomId);
            } else if (room.state.status === 'GUESSING') {
                // Time ran out for guessing - Prompter wins
                const prompter = room.state.players.find(p => p.id === room.state.prompterId);
                if (prompter) prompter.score += 200;
                room.state.winnerId = null; // No guesser won
                endRound(io, roomId);
            }
        }
    }, 1000);
};

const startGuessingPhase = (io: Server, roomId: string) => {
    const room = getRoom(roomId);
    if (!room) return;

    room.state.status = 'GUESSING';
    room.state.timer = 30;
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
