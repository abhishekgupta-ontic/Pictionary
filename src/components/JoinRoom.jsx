import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Swal from "sweetalert2";

const JoinRoom = () => {
    const {roomName, setRoomName} = useConnectionState();
    const [roomName1, setRoomName1] = useState("");
    const {playerName, setPlayerName} = useConnectionState();
    const [validationError, setValidationError] = useState("");

    const navigate = useNavigate();

    async function handleJoin() {
        const nextRoomName = roomName1.trim();
        setValidationError("");
        if (nextRoomName === "") {
            setValidationError("Room name cannot be empty");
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
        if (playerName === "") {
            setValidationError("Please enter a player name");
            alert("Please enter a player name");
            return;
        }

        let password = "";
        const isPrivateResponse = await new Promise((resolve) => {
            socket.emit("isPrivate", nextRoomName, (response) => {
                resolve(response);
            });
        });
        if (isPrivateResponse === -1) {
            setValidationError(`Room "${nextRoomName}" was not found`);
            toast.error(`Room "${nextRoomName}" was not found`, {
                position: "top-center",
                autoClose: 1000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: true,
                progress: undefined,
                theme: "light",
            });
            return;
        }

        if (isPrivateResponse === true) {
            const { value: enteredPassword } = await Swal.fire({
                title: 'This is a private room. Enter password',
                input: 'text',
                width: 400,
                inputPlaceholder: 'Enter Room password (it cannot be empty)',
                showCancelButton: true,
                cancelButtonText: 'Cancel',
                confirmButtonText: 'Join',
                cancelButtonColor: '#d33',
                confirmButtonColor: '#22c55e',
            });

            if (!enteredPassword) {
                return; // User clicked cancel or closed the modal
            }
            password = enteredPassword;
        }

        socket.emit("joinRoom", nextRoomName, playerName.trim(), password, (response) => {
            if (response.code === 200) {
                const joinedRoomName = response.roomName || nextRoomName;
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
                setValidationError(response.message || "Unable to join room");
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
                    maxLength={36}
                    onChange={(e) => {
                        setValidationError("");
                        setRoomName1(e.target.value);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            handleJoin();
                        }
                    }}
                />
                <button
                    onClick={handleJoin}
                    className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Join
                </button>
                {validationError && (
                    <p className="text-red-300 font-mono text-sm mt-3">{validationError}</p>
                )}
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
)}
export default JoinRoom
