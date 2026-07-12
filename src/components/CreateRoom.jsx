import {useState} from "react";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from 'react-router-dom';
import {ToastContainer, toast} from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Swal from "sweetalert2";

const CreateRoom = () => {
    const {roomName, setRoomName} = useConnectionState();
    const {isCreated, setIsCreated} = useConnectionState();
    const {playerName, setPlayerName} = useConnectionState();
    const [isCustom, setIsCustom] = useState(false)
    const [rounds, setRounds] = useState(3);
    const [time, setTime] = useState(60);
    const [roomType, setRoomType] = useState("public");
    const [validationError, setValidationError] = useState("");

    const navigate = useNavigate();

    async function handleCreate() {
        const nextRoomName = roomName.trim();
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
            setIsCustom(false);
            return;
        }
        if (nextRoomName.length > 32) {
            setValidationError("Room names must be 32 characters or less");
            return;
        }
        let password = "";
        if (roomType === "private") {
            const { value: enteredPassword } = await Swal.fire({
                title: 'Set Password',
                input: 'text',
                inputPlaceholder: 'Enter Room password (it cannot be empty)',
                showCancelButton: true,
                cancelButtonText: 'Cancel',
                confirmButtonText: 'Create',
                cancelButtonColor: '#d33',
                confirmButtonColor: '#22c55e',
            });

            if (!enteredPassword) {
                return; // User clicked cancel or closed the modal
            }
            password = enteredPassword;
        }

        socket.emit("createGame", nextRoomName, playerName.trim(), rounds, time, password, (response) => {
            setIsCreated(!isCreated);
            if (response.code === 200) {
                const createdRoomName = response.roomName || nextRoomName;
                setRoomName(createdRoomName);
                toast.success(response.message || `Created Room "${createdRoomName}"`, {
                    position: "top-center",
                    autoClose: 1000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                });
                navigate(`/play/?room=${createdRoomName}`);
            } else {
                setValidationError(response.message || "Unable to create room");
                toast.error(response.message || `Room "${nextRoomName}" could not be created.`, {
                    position: "top-center",
                    autoClose: 1000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: true,
                    progress: undefined,
                    theme: "light",
                    theme: "light",
                });
            }
        })
    }

    return (
        <main className="container mx-auto max-w-md border rounded-md text-center mt-8 bg-red-500">
            <h1 className="text-3xl text-center font-mono text-white pt-3 pb-3 bg-orange-500">
                Create a Room 🛖
            </h1>
            <div
                className="relative overflow-x-auto max-h-60 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 rounded-md">
                {!isCustom ? (
                    <input
                        className="border-2 border-gray-500 rounded-md p-2 w-64 placeholder:text-center text-center"
                        type="text"
                        placeholder="Enter Room Name"
                        value={roomName}
                        maxLength={36}
                        onChange={(e) => {
                            setValidationError("");
                            setRoomName(e.target.value);
                        }}
                    />
                ) : (
                    <div className="inline-block">
                        <div className="inline-block">
                            <p className="inline-block text-white">Rounds:</p>
                            <select
                                className="border-2 border-gray-500 rounded-md p-2 m-2 placeholder:text-center text-center"
                                value={rounds}
                                onChange={(e) => setRounds(e.target.value)}
                            >
                                <option value={1}>1</option>
                                <option value={2}>2</option>
                                <option value={3}>3</option>
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                            </select>
                        </div>

                        <div className="inline-block">
                            <p className="text-white inline-block">Time:</p>
                            <select
                                className="border-2 border-gray-500 rounded-md p-2 m-2 placeholder:text-center text-center"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                            >
                                <option value={10}>10</option>
                                <option value={30}>30</option>
                                <option value={60}>60</option>
                                <option value={90}>90</option>
                                <option value={120}>120</option>
                            </select>
                        </div>
                        <div className="inline-block">
                            <button onClick={() => {if (roomType === "public") {setRoomType("private")} else {setRoomType("public")}}} className="bg-red-500 text-white font-bold py-2 px-1 m-2 rounded-md hover:bg-red-400 focus:outline-none focus:ring focus:border-red-300">
                                {roomType === "public" ? "🔓" : "🔒"}
                            </button>
                        </div>
                    </div>
                )}

                <button
                    onClick={() => setIsCustom(!isCustom)}
                    className="bg-red-500 text-white font-bold py-2 px-1 m-2 rounded-md hover:bg-red-400 focus:outline-none focus:ring focus:border-red-300"
                >
                    🛠️
                </button>
                <button
                    onClick={handleCreate}
                    className="bg-green-500 text-white font-bold py-2 px-3 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Create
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

    )
}
export default CreateRoom
