import { GameState, Player, Room } from './types';

export const rooms: Record<string, Room> = {};

export const generateRoomId = (): string => {
    return Math.random().toString(36).substring(2, 6).toUpperCase();
};

export const createRoom = (hostId: string, hostName: string): Room => {
    const roomId = generateRoomId();
    const host: Player = {
        id: hostId,
        name: hostName,
        score: 0,
        isHost: true,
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
    if (room.state.status !== 'LOBBY') return null; // Can't join mid-game for now

    const player: Player = {
        id: playerId,
        name: playerName,
        score: 0,
        isHost: false,
    };

    room.state.players.push(player);
    return room;
};

export const getRoom = (roomId: string): Room | null => {
    return rooms[roomId] || null;
};

export const removePlayer = (socketId: string) => {
    for (const roomId in rooms) {
        const room = rooms[roomId];
        const playerIndex = room.state.players.findIndex(p => p.id === socketId);
        if (playerIndex !== -1) {
            room.state.players.splice(playerIndex, 1);
            if (room.state.players.length === 0) {
                delete rooms[roomId];
            }
            return roomId;
        }
    }
    return null;
};
