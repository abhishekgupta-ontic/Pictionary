import React, { useEffect, useState } from 'react';
import { socket } from '../socket.js';
import { useConnectionState } from '../ConnectionStateContext.jsx';

const CurrUsers = () => {
    const [players, setPlayers] = useState([]);

    const { roomName, setRoomName } = useConnectionState();
    const { playerName, setPlayerName } = useConnectionState();

    const refreshPlayerList = () => {
        socket.emit('getPlayerList', roomName);
    };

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
        <div className="">
            <div className="bg-yellow-200 flex items-center justify-between p-4 mb-4">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Current Users</h1>
                <button
                    onClick={refreshPlayerList}
                    className="bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 focus:outline-none"
                >
                    Refresh
                </button>
            </div>
            <ul className="p-4 max-w-md divide-y divide-gray-200 dark:divide-gray-700">
                {players.map((player, index) => (
                    <li key={index} className="pb-3 sm:pb-4">
                        <div className="flex items-center space-x-4 rtl:space-x-reverse">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                    {player.username}
                                </p>
                            </div>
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
