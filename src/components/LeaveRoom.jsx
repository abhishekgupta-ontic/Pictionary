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
        socket.emit("leaveRoom", room, playerName);
        setRoomName("");
        navigate("/");
    }
    return (
        <main className="w-1/4">
            <div className="p-4 flex flex-col h-full justify-between">
                <button
                    onClick={handleClick}
                    className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Leave
                </button>
            </div>
        </main>
    )
}
export default LeaveRoom
