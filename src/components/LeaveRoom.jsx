import { socket} from "../socket.js";
import { useConnectionState } from "../ConnectionStateContext.jsx";
import { useParams } from "react-router-dom";
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const LeaveRoom = () => {
    const { playerName } = useConnectionState();
    const { roomName, setRoomName } = useConnectionState();
    const { isStarted, setIsStarted } = useConnectionState();
    const { timer, setTimer } = useConnectionState();

    const urlParams = new URLSearchParams(window.location.search);
    const room = urlParams.get('room');

    const navigate = useNavigate();

    function handleClick() {
        socket.emit("leaveRoom", room, playerName);
        setRoomName("");
        setIsStarted(false);
        setTimer(0);
        toast.success(`Left Room "${room}"`, {
            position: "top-center",
            autoClose: 1000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: false,
            draggable: true,
            progress: undefined,
            theme: "light",
        });
        navigate("/");
    }
    return (
        <main>
                <button
                    onClick={handleClick}
                    className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 focus:outline-none"
                >
                    Leave Room
                </button>
            <ToastContainer
                position="top-center"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover={false}
                theme="dark"
            />
        </main>
    )
}
export default LeaveRoom
