import { socket} from "../socket.js";
import { useConnectionState } from "../ConnectionStateContext.jsx";
import { useParams } from "react-router-dom";
import { useNavigate } from 'react-router-dom';

const LeaveRoom = () => {
    const { playerName } = useConnectionState();
    const { roomName, setRoomName } = useConnectionState();

    const urlParams = new URLSearchParams(window.location.search);
    const room = urlParams.get('room');

    const navigate = useNavigate();

    function handleClick() {
        console.log(room);
        socket.emit("leaveRoom", room, playerName);
        console.log("leave room");
    }
    return (
        <main>
            <div className="container mx-auto mt-8 max-w-md border rounded-md bg-green-500">
                <button onClick={handleClick} className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300">
                    Leave
                </button>
            </div>
        </main>
    )
}
export default LeaveRoom
