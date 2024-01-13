import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
const CreateRoom = () => {
    const {roomName, setRoomName} = useConnectionState();
    const {isCreated, setIsCreated} = useConnectionState();
    const {playerName, setPlayerName} = useConnectionState();

    const navigate = useNavigate();

    function handleCreate() {
        if (roomName === "") {
            toast.error("Room name cannot be empty", {
                position: "top-center",
                autoClose: 1000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: true,
                progress: undefined,
                theme: "light"
            });
            return;
        }
        socket.emit("createGame", roomName, playerName, (response) => {
            setIsCreated(!isCreated);
            if (response.code == 400)
            {
                toast.error(`Room "${roomName}" already exists.`, {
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
            else {
                toast.success(`Created Room "${roomName}"`, {
                    position: "top-center",
                    autoClose: 1000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                });
                navigate(`/play/?room=${roomName}`);
            }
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
export default CreateRoom
