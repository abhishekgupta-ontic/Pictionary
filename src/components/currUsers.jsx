import React, { useEffect, useState } from 'react';
import { socket } from '../socket.js';
import { useConnectionState } from '../ConnectionStateContext.jsx';

const CurrUsers = () => {
    const [players, setPlayers] = useState([]);

    const { roomName, setRoomName } = useConnectionState();
    const { playerName, setPlayerName } = useConnectionState();
    const { hostName } = useConnectionState();

    const refreshPlayerList = () => {
        socket.emit('getPlayerList', roomName);
    };

    const kickPlayer = (player) => {
        socket.emit('kickVote', roomName, player, playerName);
    }
    useEffect(() => {
        // Function to handle updates when the player list is received
        const handlePlayerList = (playerList) => {
            // Sort players based on their scores
            const sortedPlayers = playerList.sort((a, b) => b.score - a.score);
            setPlayers(sortedPlayers);
        };

        // Initial fetch of player list
        refreshPlayerList();

        // Listen for updates to the player list
        socket.on('getPlayerList', handlePlayerList);

        // Cleanup the socket listener when the component unmounts
        return () => {
            socket.off('getPlayerList', handlePlayerList);
        };
    }, [roomName]);

    return (
        <div>
            <div className="bg-green-500 flex items-center justify-between p-4 mb-4">
                <h1 className="text-3xl font-mono text-black">Current Users</h1>
                <button
                    onClick={refreshPlayerList}
                    className="text-white text-3xl rounded-md focus:outline-none"
                >
                    🔄
                </button>
            </div>
            <ul className="relative overflow-x-auto max-h-85 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 h-60">
                {players.map((player, index) => (
                    <li key={index} className="pb-3 sm:pb-4">
                        <div className="flex items-center space-x-4 rtl:space-x-reverse">
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-gray-900 dark:text-white whitespace-nowrap font-mono text-xl">
                                    {hostName.turn === player.socketId ? '🧑‍🎨' : '🥷🏻'} {player.username} {player.socketId === socket.id ? '(You)' : ''}
                                </p>
                            </div>
                            {player.socketId !== socket.id && (
                                <button
                                    onClick={() => kickPlayer(player)}
                                    className="inline-flex items-center text-base font-semibold text-red-500 hover:text-red-700 cursor-pointer"
                                >
                                    🚫 Kick
                                </button>
                            )}
                            <div
                                className="inline-flex items-center text-base font-semibold text-gray-900 dark:text-white">
                                {player.score}
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default CurrUsers;
