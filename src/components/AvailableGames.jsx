import {socket} from "../socket.js";
import {useEffect, useState} from "react";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {Link} from "react-router-dom";

const AvailableGames = () => {
    const {isConnected} = useConnectionState();
    const {rooms, setRooms} = useConnectionState();
    const {isCreated} = useConnectionState();

    useEffect(() => {
        console.log("useEffect ran");
        if (!isConnected) {
            setRooms([]);
        }
        socket.emit("getRooms", (room) => {
            setRooms(room);
        });
    }, [isConnected, isCreated]);

    useEffect(() => {
        socket.on("addToGameList", (room) => {
            setRooms((rooms) => [...rooms, room]);
        });
    }, []);

    return (
        <main className="container mx-auto mt-8 max-w-md border rounded-md bg-green-500">
            <h1 className="text-3xl text-center font-mono text-black mb-4 mt-4 bg-green-500">Available Rooms</h1>
            <div
                className="relative overflow-x-auto max-h-60 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 rounded-md">
                <table className="w-full text-sm text-white">
                    <thead className="text-xs uppercase bg-gray-700 dark:bg-gray-900 dark:text-gray-400">
                    </thead>
                    <tbody>
                    {rooms.map((room) => (
                        <tr
                            key={room}
                            className="bg-gray-600 border-b border-gray-700 dark:bg-gray-700 dark:border-gray-800"
                        >
                            <td className="px-6 py-4 font-medium whitespace-nowrap font-mono text-xl">
                                🔥 {room}
                            </td>
                            <td className="px-6 py-4 text-right">
                                <Link to={`/play/?room=${room}`}
                                      className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300">
                                    Join
                                </Link>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </main>
    );
};

export default AvailableGames;
