import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';

const JoinRoom = () => {
    const [roomName, setRoomName] = useState("");
    const {playerName, setPlayerName} = useConnectionState();

    const navigate = useNavigate();

    function handleJoin() {
        if (roomName === "") {
            alert("Please enter a room name");
            return;
        }
        if (playerName === "") {
            alert("Please enter a player name");
            return;
        }

        socket.emit("joinRoom", roomName, playerName, (response) => {
            if (response.code === 200) {
                console.log(response);
                navigate(`/play/?room=${roomName}`);
            } else {
                alert(response.message);
            }
        });


    }

    return (
        <main className="container mx-auto mt-8 max-w-md border rounded-md text-center mt-8 bg-yellow-200">
            <h1 className="text-3xl text-center font-mono text-black pt-3 pb-3 bg-red-500">Join a Room</h1>
            <input
                className="border-2 border-gray-500 rounded-md p-2 m-2"
                type="text"
                placeholder="Room Name"
                onChange={(e) => setRoomName(e.target.value)}
            />
            <button
                onClick={handleJoin}
                className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
            >
                Join
            </button>
        </main>
    )
}
export default JoinRoom
