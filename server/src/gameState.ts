import { GameConfig, GameState, Player, Room } from './types';

export const rooms: Record<string, Room> = {};

export const generateRoomId = (): string => {
    return Math.floor(1000 + Math.random() * 9000).toString();
};

export const createRoom = (hostId: string, hostName: string, config: GameConfig): Room => {
    const roomId = generateRoomId();
    const host: Player = {
        id: hostId,
        name: hostName,
        score: 0,
        isHost: true,
        connected: true,
        isPlaying: true,
    };

    const initialState: GameState = {
        roomId,
        status: 'LOBBY',
        currentRound: 0,
        prompterId: null,
        targetWord: null,
        currentImage: null,
        timer: 0,
        winnerId: null,
        players: [host],
        prompt: null,
        config,
        messages: [],
        correctGuessers: [],
    };

    const room: Room = {
        id: roomId,
        state: initialState,
        timerInterval: null,
    };

    rooms[roomId] = room;
    return room;
};

export const joinRoom = (roomId: string, playerId: string, playerName: string): Room | null => {
    const room = rooms[roomId];
    if (!room) return null;

    // Allow joining mid-game, but set isPlaying based on status
    const isPlaying = room.state.status === 'LOBBY';

    const player: Player = {
        id: playerId,
        name: playerName,
        score: 0,
        isHost: false,
        connected: true,
        isPlaying,
    };

    room.state.players.push(player);
    return room;
};

export const getRoom = (roomId: string): Room | null => {
    return rooms[roomId] || null;
};

export const removePlayer = (socketId: string, io: any, immediate: boolean = false) => {
    for (const roomId in rooms) {
        const room = rooms[roomId];
        const player = room.state.players.find(p => p.id === socketId);
        if (player) {
            const doRemove = () => {
                const index = room.state.players.indexOf(player);
                if (index !== -1) {
                    room.state.players.splice(index, 1);
                    if (room.state.players.length === 0) {
                        delete rooms[roomId];
                    } else {
                        // If host left, assign new host
                        if (player.isHost && room.state.players.length > 0) {
                            room.state.players[0].isHost = true;
                        }
                        io.to(roomId).emit('state_update', room.state);
                    }
                }
            };

            if (immediate) {
                doRemove();
            } else {
                player.connected = false;
                // Start grace period (60s)
                setTimeout(() => {
                    // Check if still disconnected
                    if (!player.connected) {
                        doRemove();
                    }
                }, 60000);
            }
            return roomId;
        }
    }
    return null;
};

export const reconnectPlayer = (roomId: string, playerId: string): Room | null => {
    const room = rooms[roomId];
    if (!room) return null;

    const player = room.state.players.find(p => p.id === playerId);
    if (player) {
        player.connected = true;
        return room;
    }
    return null;
};

export const getPublicRooms = (): Room[] => {
    return Object.values(rooms).filter(r => !r.state.config.isPrivate);
};
