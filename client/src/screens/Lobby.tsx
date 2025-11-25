import React, { useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { HowToPlay } from '../components/HowToPlay';
import { Modal } from '../components/Modal';
import type { GameConfig } from '../types';

interface LobbyProps {
    socket: Socket;
}

type MenuState = 'MENU' | 'CREATE' | 'JOIN' | 'PUBLIC';

export const Lobby: React.FC<LobbyProps> = ({ socket }) => {
    const [menuState, setMenuState] = useState<MenuState>('MENU');
    const [playerName, setPlayerName] = useState('');
    const [roomId, setRoomId] = useState('');
    const [promptTime, setPromptTime] = useState(60);
    const [guessTime, setGuessTime] = useState(60);
    const [minPlayers, setMinPlayers] = useState(3);
    const [isPrivate, setIsPrivate] = useState(false);
    const [publicRooms, setPublicRooms] = useState<any[]>([]);

    const [errorModal, setErrorModal] = useState<{ isOpen: boolean, message: string }>({ isOpen: false, message: '' });

    const showError = (message: string) => {
        setErrorModal({ isOpen: true, message });
    };

    // Generate or retrieve stable User ID
    useEffect(() => {
        let storedId = localStorage.getItem('diffusio_user_id');
        if (!storedId) {
            storedId = crypto.randomUUID();
            localStorage.setItem('diffusio_user_id', storedId);
        }
        // Register user with socket
        socket.emit('register_user', storedId);
    }, [socket]);

    const getUserId = () => localStorage.getItem('diffusio_user_id') || '';

    const handleCreateRoom = () => {
        if (!playerName) return showError('Enter name first!');
        const config: GameConfig = {
            promptTime,
            guessTime,
            isPrivate,
            minPlayers,
        };
        socket.emit('create_room', { playerName, config, userId: getUserId() });
    };

    const handleJoinRoom = () => {
        if (!playerName) return showError('Enter name first!');
        if (!roomId) return showError('Enter room code!');
        socket.emit('join_room', { roomId, playerName, userId: getUserId() });
    };

    const fetchPublicRooms = () => {
        socket.emit('get_public_rooms');
    };

    useEffect(() => {
        if (menuState === 'PUBLIC') {
            fetchPublicRooms();
            const interval = setInterval(fetchPublicRooms, 5000);
            return () => clearInterval(interval);
        }
    }, [menuState]);

    useEffect(() => {
        socket.on('public_rooms_list', (rooms) => {
            setPublicRooms(rooms);
        });
        return () => {
            socket.off('public_rooms_list');
        };
    }, [socket]);

    const renderMenu = () => (
        <div className="space-y-4 w-full">
            <div>
                <label className="font-bold block mb-2">YOUR NAME</label>
                <Input
                    placeholder="ENTER NAME..."
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={12}
                />
            </div>
            <div className="grid gap-4">
                <Button className="w-full text-lg" onClick={() => {
                    if (!playerName) return showError('Enter name first!');
                    setMenuState('CREATE');
                }}>
                    CREATE ROOM
                </Button>
                <Button variant="secondary" className="w-full text-lg" onClick={() => {
                    if (!playerName) return showError('Enter name first!');
                    setMenuState('JOIN');
                }}>
                    JOIN WITH CODE
                </Button>
                <Button variant="secondary" className="w-full text-lg bg-neo-green" onClick={() => {
                    if (!playerName) return showError('Enter name first!');
                    setMenuState('PUBLIC');
                }}>
                    PUBLIC ROOMS
                </Button>
            </div>
        </div>
    );

    const renderCreate = () => (
        <div className="space-y-4 w-full">
            <div className="flex items-center gap-2 mb-4">
                <Button variant="secondary" onClick={() => setMenuState('MENU')}>← BACK</Button>
                <h2 className="font-bold text-xl">CREATE ROOM</h2>
            </div>

            <div className="space-y-4 border-t-2 border-neo-black pt-4">
                <h3 className="font-bold text-lg">GAME SETTINGS</h3>

                <div>
                    <label className="font-bold block mb-1">MIN PLAYERS: {minPlayers}</label>
                    <input
                        type="range"
                        min="2"
                        max="8"
                        value={minPlayers}
                        onChange={(e) => setMinPlayers(Number(e.target.value))}
                        className="w-full accent-neo-black cursor-pointer"
                    />
                </div>

                <div>
                    <label className="font-bold block mb-1">PROMPT TIME: {promptTime}s</label>
                    <input
                        type="range"
                        min="15"
                        max="60"
                        step="5"
                        value={promptTime}
                        onChange={(e) => setPromptTime(Number(e.target.value))}
                        className="w-full accent-neo-black cursor-pointer"
                    />
                </div>

                <div>
                    <label className="font-bold block mb-1">GUESS TIME: {guessTime}s</label>
                    <input
                        type="range"
                        min="15"
                        max="60"
                        step="5"
                        value={guessTime}
                        onChange={(e) => setGuessTime(Number(e.target.value))}
                        className="w-full accent-neo-black cursor-pointer"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="private"
                        checked={isPrivate}
                        onChange={(e) => setIsPrivate(e.target.checked)}
                        className="w-5 h-5 accent-neo-black cursor-pointer"
                    />
                    <label htmlFor="private" className="font-bold cursor-pointer select-none">PRIVATE ROOM</label>
                </div>

                <Button className="w-full text-lg mt-4" onClick={handleCreateRoom}>
                    START LOBBY
                </Button>
            </div>
        </div>
    );

    const renderJoin = () => (
        <div className="space-y-4 w-full">
            <div className="flex items-center gap-2 mb-4">
                <Button variant="secondary" onClick={() => setMenuState('MENU')}>← BACK</Button>
                <h2 className="font-bold text-xl">JOIN ROOM</h2>
            </div>

            <div>
                <label className="font-bold block mb-2">ROOM CODE</label>
                <Input
                    placeholder="1234"
                    className="text-center tracking-widest text-2xl"
                    value={roomId}
                    onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                        setRoomId(val);
                    }}
                    maxLength={4}
                    type="tel"
                />
            </div>

            <Button className="w-full text-lg" onClick={handleJoinRoom}>
                JOIN GAME
            </Button>
        </div>
    );

    const renderPublic = () => (
        <div className="space-y-4 w-full">
            <div className="flex items-center gap-2 mb-4">
                <Button variant="secondary" onClick={() => setMenuState('MENU')}>← BACK</Button>
                <h2 className="font-bold text-xl">PUBLIC ROOMS</h2>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                {publicRooms.length === 0 ? (
                    <div className="text-center font-bold text-gray-500 py-8">NO PUBLIC ROOMS FOUND</div>
                ) : (
                    publicRooms.map(room => (
                        <div key={room.id} className="border-2 border-neo-black p-2 flex justify-between items-center hover:bg-gray-100 cursor-pointer"
                            onClick={() => {
                                setRoomId(room.id);
                                socket.emit('join_room', { roomId: room.id, playerName, userId: getUserId() });
                            }}>
                            <div>
                                <div className="font-bold">HOST: {room.host}</div>
                                <div className="text-xs font-bold text-gray-500">PLAYERS: {room.players}</div>
                            </div>
                            <Button size="sm">JOIN</Button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-neo-blue flex flex-col items-center justify-center p-4 gap-8">
            <Card className="w-full max-w-md space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-4xl font-black uppercase tracking-tighter">Diffusio</h1>
                    <p className="font-bold text-xl">AI Hide & Seek</p>
                </div>

                {menuState === 'MENU' && renderMenu()}
                {menuState === 'CREATE' && renderCreate()}
                {menuState === 'JOIN' && renderJoin()}
                {menuState === 'PUBLIC' && renderPublic()}
            </Card>

            <HowToPlay />

            <Modal
                isOpen={errorModal.isOpen}
                title="OOPS!"
                message={errorModal.message}
                onCancel={() => setErrorModal({ isOpen: false, message: '' })}
                cancelText="OK"
            />
        </div>
    );
};
