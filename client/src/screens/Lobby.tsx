import React, { useState } from 'react';
import { Socket } from 'socket.io-client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';

interface LobbyProps {
    socket: Socket;
}

export const Lobby: React.FC<LobbyProps> = ({ socket }) => {
    const [playerName, setPlayerName] = useState('');
    const [roomId, setRoomId] = useState('');

    const handleCreateRoom = () => {
        if (!playerName) return alert('Enter name first!');
        socket.emit('create_room', playerName);
    };

    const handleJoinRoom = () => {
        if (!playerName) return alert('Enter name first!');
        if (!roomId) return alert('Enter room code!');
        socket.emit('join_room', { roomId, playerName });
    };

    return (
        <div className="min-h-screen bg-neo-blue flex items-center justify-center p-4">
            <Card className="w-full max-w-md space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-4xl font-black uppercase tracking-tighter">Diffusio</h1>
                    <p className="font-bold text-xl">AI Hide & Seek</p>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="font-bold block mb-2">YOUR NAME</label>
                        <Input
                            placeholder="ENTER NAME..."
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            maxLength={12}
                        />
                    </div>

                    <div className="pt-4 border-t-2 border-neo-black space-y-4">
                        <Button className="w-full text-lg" onClick={handleCreateRoom}>
                            CREATE NEW ROOM
                        </Button>

                        <div className="flex items-center gap-2">
                            <div className="h-0.5 bg-neo-black flex-1"></div>
                            <span className="font-bold">OR</span>
                            <div className="h-0.5 bg-neo-black flex-1"></div>
                        </div>

                        <div className="flex gap-2">
                            <Input
                                placeholder="ROOM CODE"
                                className="uppercase text-center tracking-widest"
                                value={roomId}
                                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                                maxLength={4}
                            />
                            <Button variant="secondary" onClick={handleJoinRoom}>
                                JOIN
                            </Button>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};
