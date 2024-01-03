import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';

const CreateRoom = () => {
    const {roomName, setRoomName} = useConnectionState();
    const {isCreated, setIsCreated} = useConnectionState();
    const {playerName, setPlayerName} = useConnectionState();

    const navigate = useNavigate();

    function handleCreate() {
        if (roomName === "") {
            alert("Please enter a room name");
            return;
        }
        socket.emit("createGame", roomName, playerName, (response) => {
            setIsCreated(!isCreated);
            if (response.code == 400)
                alert(response.message);
            else
                navigate(`/play/?room=${roomName}`);
        })
    }

    return (
        <main className="container mx-auto max-w-md border rounded-md text-center mt-8 bg-red-500">
            <h1 className="text-3xl text-center font-mono text-white pt-3 pb-3 bg-orange-500">Create a Room 🛖</h1>
            <div
                className="relative overflow-x-auto max-h-60 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 rounded-md">
                <input
                    className="border-2 border-gray-500 rounded-md p-2 m-2 w-72 placeholder:text-center text-center"
                    type="text"
                    placeholder="Enter Room Name"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                />
                <button
                    onClick={handleCreate}
                    className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Create
                </button>
            </div>
        </main>

    )
}
export default CreateRoom
