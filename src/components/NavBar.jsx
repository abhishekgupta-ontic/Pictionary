import {Link} from "react-router-dom";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {useEffect} from "react";

const NavBar = () => {
    const {isConnected, setIsConnected, playerName, setPlayerName} = useConnectionState();

    useEffect(() => {
        const handleNotUnique = () => {
            setIsConnected(false);
            toast.error("Username already taken", {
                position: "top-center",
                autoClose: 1000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: true,
                progress: undefined,
                theme: "light"
            });
        };

        socket.on("notUnique", handleNotUnique);

        return () => {
            socket.off("notUnique", handleNotUnique);
        };
    }, [setIsConnected]);

    function handleConnect() {
        if (playerName === "") {
            toast.error("Please Enter Player name", {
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
        if (!isConnected) {
            socket.auth = {playerName};
            socket.connect();
            setIsConnected(true);
        } else {
            socket.disconnect();
            setIsConnected(false);
        }
    }

    return (
        <main>
            <nav className="bg-blue-400">
                <div className="container mx-auto flex justify-between items-center p-4 h-19">
                    <Link
                        to="/"
                        className="text-4xl text-white font-mono font-bold hover:underline"
                    >
                        🎨Pictionary🖌
                    </Link>
                    {/*<div className="flex items-center justify-center flex-grow">*/}
                    {/*    /!* Centered container *!/*/}
                    {/*    <h1 className="text-4xl text-white font-mono">Pictionary</h1>*/}
                    {/*</div>*/}
                    <div className="ml-auto flex items-center">
                        {isConnected ? (
                            <div className="mr-4">
                                <h1 className="text-2xl text-white font-mono">Username: {playerName}</h1>
                            </div>
                        ) : (
                            <input
                                className="border-2 border-gray-500 rounded-md mr-4 px-2 py-1.5 font-mono"
                                type="text"
                                placeholder="Player Name"
                                value={playerName}
                                onChange={(e) => setPlayerName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleConnect();
                                    }
                                }}
                            />
                        )}
                        <button
                            onClick={handleConnect}
                            className={`py-2 px-4 rounded ${
                                isConnected
                                    ? "bg-red-500 hover:bg-red-700 focus:outline-none focus:ring focus:border-red-300"
                                    : "bg-green-500 hover:bg-green-700 focus:outline-none focus:ring focus:border-green-300"
                            } text-white`}
                        >
                            {isConnected ? "Connected" : "Connect"}
                        </button>

                    </div>
                </div>
            </nav>
            <ToastContainer
                position="top-center"
                autoClose={1000}
                hideProgressBar={false}
                closeOnClick
                pauseOnHover={false}
                draggable
                progress={undefined}
                theme="light"
            />
        </main>
    );
};

export default NavBar;
