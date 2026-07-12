import {socket} from "../socket.js";
import React from "react";
import {useEffect, useState} from "react";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {Link} from "react-router-dom";
import JoinRoom from "./JoinRoom.jsx";
import RoomJoinbtn from "./RoomJoinbtn.jsx";

const AvailableGames = () => {
    const {isConnected} = useConnectionState();
    const {rooms, setRooms} = useConnectionState();
    const {isCreated} = useConnectionState();

    const [roomSet, setRoomSet] = useState(new Set());

    useEffect(() => {
        if (!isConnected) {
            setRooms([]);
        }

        const handleGetRooms = (room) => {
            setRooms(room);
            setRoomSet(new Set(room));
        };

        const handleAddToGameList = (room) => {
            setRooms((prevRooms) => [...prevRooms, room]);
            setRoomSet((prevRoomSet) => new Set([...prevRoomSet, room]));
        };

        const handleRemoveFromGameList = (roomName) => {
            setRooms((prevRooms) => prevRooms.filter((r) => r.name !== roomName));
            setRoomSet((prevRoomSet) => new Set([...prevRoomSet].filter((r) => r.name !== roomName)));
        };

        socket.emit("getRooms", handleGetRooms);
        socket.on("addToGameList", handleAddToGameList);
        socket.on("removeFromGameList", handleRemoveFromGameList);

        return () => {
            socket.off("addToGameList", handleAddToGameList);
            socket.off("removeFromGameList", handleRemoveFromGameList);
        };
    }, [isConnected, isCreated]);

    function refreshRoomList() {
        const handleGetRooms = (room) => {
            setRooms(room);
            setRoomSet(new Set(room));
        };
        socket.emit("getRooms", handleGetRooms);
    }
    return (
        <main className="container mx-auto mt-8 max-w-md border rounded-md bg-green-500">
            <div className="flex items-center justify-center">
                <h1 className="text-3xl font-mono text-black mb-4 mt-4 bg-green-500">Available Rooms 🏘️</h1>
                <button
                    onClick={refreshRoomList}
                    className="text-white text-3xl rounded-md ml-4 focus:outline-none"
                >
                    🔄
                </button>
            </div>
            <div
                className="relative overflow-x-auto max-h-40 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-3 rounded-md">
                <table className="w-full text-sm text-white">
                    <thead className="text-xs uppercase bg-gray-700 dark:bg-gray-900 dark:text-gray-400">
                    </thead>
                    <tbody>
                    {/*{rooms.map((room) => (*/}
                    {/*    <tr*/}
                    {/*        key={room}*/}
                    {/*        className="bg-gray-600 border-b border-gray-700 dark:bg-gray-700 dark:border-gray-800"*/}
                    {/*    >*/}
                    {/*        <td className="px-6 py-4 font-medium whitespace-nowrap font-mono text-xl">*/}
                    {/*            🔥 {room}*/}
                    {/*        </td>*/}
                    {/*        <td className="px-6 py-4 text-right">*/}
                    {/*            <Link to={`/play/?room=${room}`}*/}
                    {/*                  className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300">*/}
                    {/*                Join*/}
                    {/*            </Link>*/}
                    {/*        </td>*/}
                    {/*    </tr>*/}
                    {/*))}*/}

                    {Array.from(roomSet).map((room) => (
                        <React.Fragment key={room.roomKey || room.name}>
                            <tr
                                className="bg-gray-600 border-b border-gray-700 dark:bg-gray-700 dark:border-gray-800"
                            >
                                <td className="px-6 py-4 font-medium whitespace-nowrap font-mono text-xl">
                                    🔥 {room.name}
                                    {room.createdBy && (
                                        <span className="block text-xs text-gray-300">Host: {room.createdBy}</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap font-mono text-lg">
                                    {room.count}/{room.maxPlayers || 8} 👤
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap font-mono text-lg">
                                    {room.isPrivate ? "🔐" : "🔓"}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-gray-300">
                                    {room.lastActiveAt ? new Date(room.lastActiveAt).toLocaleTimeString() : "New"}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <RoomJoinbtn room={room.name} isPrivate={room.isPrivate}/>
                                </td>
                            </tr>
                        </React.Fragment>
                    ))}

                    </tbody>
                </table>
            </div>
        </main>
    );
};

export default AvailableGames;
