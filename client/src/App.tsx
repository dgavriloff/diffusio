import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { Lobby } from './screens/Lobby';
import { GameRoom } from './screens/GameRoom';
import { Card } from './components/Card';
import type { GameState } from './types';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const socket: Socket = io(SERVER_URL);

function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [playerId, setPlayerId] = useState<string>(() => localStorage.getItem('diffusio_user_id') || '');

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
      // Use stored ID if available, otherwise wait for Lobby to generate it
      const storedId = localStorage.getItem('diffusio_user_id');
      if (storedId) {
        setPlayerId(storedId);
        socket.emit('register_user', storedId);
      }
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    function onStateUpdate(newState: GameState) {
      setGameState(newState);
    }

    function onRoomCreated(newState: GameState) {
      setGameState(newState);
    }

    function onTimerUpdate(timer: number) {
      setGameState(prev => prev ? { ...prev, timer } : null);
    }

    function onError(msg: string) {
      alert(msg);
    }

    function onGameEnded() {
      setGameState(null);
      localStorage.removeItem('diffusio_room_id');
      alert('Game ended by host.');
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('state_update', onStateUpdate);
    socket.on('room_created', onRoomCreated);
    socket.on('timer_update', onTimerUpdate);
    socket.on('error', onError);
    socket.on('game_ended', onGameEnded);

    socket.on('error', onError);

    // Attempt reconnection if we have a stored room ID and user ID
    const storedRoomId = localStorage.getItem('diffusio_room_id');
    const storedUserId = localStorage.getItem('diffusio_user_id');
    if (storedRoomId && storedUserId) {
      socket.emit('reconnect_game', { roomId: storedRoomId, userId: storedUserId });
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('state_update', onStateUpdate);
      socket.off('room_created', onRoomCreated);
      socket.off('timer_update', onTimerUpdate);
      socket.off('error', onError);
      socket.off('game_ended', onGameEnded);
    };
  }, []);

  // Save room ID when joining/creating
  useEffect(() => {
    if (gameState?.roomId) {
      localStorage.setItem('diffusio_room_id', gameState.roomId);
    } else {
      localStorage.removeItem('diffusio_room_id');
    }
  }, [gameState?.roomId]);

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-neo-yellow flex items-center justify-center p-4">
        <Card>
          <h1 className="text-2xl font-bold mb-4">Connecting to server...</h1>
        </Card>
      </div>
    );
  }

  if (!gameState) {
    return <Lobby socket={socket} />;
  }

  return <GameRoom gameState={gameState} socket={socket} playerId={playerId} />;
}

export default App;
