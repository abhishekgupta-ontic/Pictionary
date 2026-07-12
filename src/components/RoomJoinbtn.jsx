import {Link, useNavigate} from 'react-router-dom';
import { socket } from '../socket.js';
import { useConnectionState } from '../ConnectionStateContext.jsx';
import {toast} from "react-toastify";
import Swal from 'sweetalert2';

const RoomJoinButton = ({ room, isPrivate }) => {
    const { playerName } = useConnectionState();
    const {roomName, setRoomName} = useConnectionState();
    const navigate = useNavigate();

    const handleJoinRoom = async () => {
        let password = "";
        if (isPrivate) {
            const { value: enteredPassword } = await Swal.fire({
                title: 'Enter password',
                input: 'text',
                inputPlaceholder: 'Enter Room password',
                showCancelButton: true,
                cancelButtonText: 'Cancel',
                confirmButtonText: 'Join',
                cancelButtonColor: '#d33',
                confirmButtonColor: '#22c55e',
            });

            if (!enteredPassword) {
                return;
            }

            password = enteredPassword;
        }

        socket.emit("joinRoom", room, playerName, password, (response) => {
            if (response.code === 200) {
                const joinedRoomName = response.roomName || room;
                toast.success(response.message || `Joined Room "${joinedRoomName}"`, {
                    position: "top-center",
                    autoClose: 1000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                });
                setRoomName(joinedRoomName);
                navigate(`/play/?room=${joinedRoomName}`);
            } else {
                toast.error(response.message, {
                    position: "top-center",
                    autoClose: 1000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                });
            }
        });
    };

    return (
        <button
            onClick={handleJoinRoom}
            className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
        >
            Join
        </button>
    );
};

export default RoomJoinButton;
