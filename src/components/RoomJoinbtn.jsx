import {Link, useNavigate} from 'react-router-dom';
import { socket } from '../socket.js';
import { useConnectionState } from '../ConnectionStateContext.jsx';

const RoomJoinButton = ({ room }) => {
    const { playerName } = useConnectionState();
    const {roomName, setRoomName} = useConnectionState();
    const navigate = useNavigate();

    const handleJoinRoom = () => {

        socket.emit("joinRoom", room, playerName, (response) => {
            if (response.code === 200) {
                console.log(response);
                setRoomName(room);
                navigate(`/play/?room=${room}`);
            } else {
                alert(response.message);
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
