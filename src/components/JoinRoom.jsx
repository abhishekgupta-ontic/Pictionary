import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';

const JoinRoom = () => {
    const {roomName, setRoomName} = useConnectionState();
    const [roomName1, setRoomName1] = useState("");
    const {playerName, setPlayerName} = useConnectionState();

    const navigate = useNavigate();

    function handleJoin() {
        if (roomName1 === "") {
            alert("Please enter a room name");
            return;
        }
        if (playerName === "") {
            alert("Please enter a player name");
            return;
        }

        socket.emit("joinRoom", roomName1, playerName, (response) => {
            if (response.code === 200) {
                console.log(response);
                setRoomName(roomName1);
                navigate(`/play/?room=${roomName1}`);
            } else {
                alert(response.message);
            }
        });


    }

    return (
        <main className="container mx-auto max-w-md border rounded-md text-center mt-8 bg-red-500">
            <h1 className="text-3xl text-center font-mono text-white pt-3 pb-3 bg-orange-500">Join a Room 🏠</h1>
            <div
                className="relative overflow-x-auto max-h-60 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 rounded-md">
                <input
                    className="border-2 border-gray-500 rounded-md p-2 m-2 w-72  placeholder:text-center text-center"
                    type="text"
                    placeholder="Enter Room Name"
                    onChange={(e) => setRoomName1(e.target.value)}
                />
                <button
                    onClick={handleJoin}
                    className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Join
                </button>
            </div>
        </main>
)}
export default JoinRoom
