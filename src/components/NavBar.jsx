import {Link} from "react-router-dom";
import {SOCKET_URL, socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {useEffect} from "react";

const NavBar = () => {
    const {
        isConnected,
        setIsConnected,
        connectionStatus,
        setConnectionStatus,
        lastSocketError,
        setLastSocketError,
        lastConnectedAt,
        setLastConnectedAt,
        playerName,
        setPlayerName
    } = useConnectionState();

    useEffect(() => {
        const handleNotUnique = () => {
            setIsConnected(false);
            setConnectionStatus("disconnected");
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
        const handleConnect = () => {
            setIsConnected(true);
            setConnectionStatus("connected");
            setLastSocketError("");
            setLastConnectedAt(new Date().toLocaleTimeString());
        };
        const handleDisconnect = (reason) => {
            setIsConnected(false);
            setConnectionStatus(reason === "io server disconnect" ? "disconnected" : "reconnecting");
            setLastSocketError(reason || "");
        };
        const handleConnectError = (error) => {
            setIsConnected(false);
            setConnectionStatus("error");
            setLastSocketError(error.message);
            toast.error(`Connection failed: ${error.message}`, {
                position: "top-center",
                autoClose: 1500,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: true,
                progress: undefined,
                theme: "light"
            });
        };
        const handleReconnectAttempt = () => {
            setConnectionStatus("reconnecting");
        };

        socket.on("notUnique", handleNotUnique);
        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.io.on("reconnect_attempt", handleReconnectAttempt);

        return () => {
            socket.off("notUnique", handleNotUnique);
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
        };
    }, [setConnectionStatus, setIsConnected, setLastConnectedAt, setLastSocketError]);

    /**
     * Connects or disconnects the player based on the current connection state.
     *
     * Displays an error notification when the player name is empty.
     */
    function handleConnect() {
        if (playerName.trim() === "") {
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
            setConnectionStatus("connecting");
            setLastSocketError("");
            socket.auth = {playerName: playerName.trim()};
            socket.connect();
            setIsConnected(true);
        } else {
            socket.disconnect();
            setIsConnected(false);
            setConnectionStatus("disconnected");
        }
    }

    const isConnecting = connectionStatus === "connecting" || connectionStatus === "reconnecting";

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
                            <div className="mr-4 text-right">
                                <h1 className="text-2xl text-white font-mono">Username: {playerName}</h1>
                                <p className="text-xs text-white font-mono">
                                    {connectionStatus} {lastConnectedAt ? `at ${lastConnectedAt}` : ""}
                                </p>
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
                            disabled={isConnecting}
                            className={`py-2 px-4 rounded ${
                                isConnected
                                    ? "bg-red-500 hover:bg-red-700 focus:outline-none focus:ring focus:border-red-300"
                                    : "bg-green-500 hover:bg-green-700 focus:outline-none focus:ring focus:border-green-300"
                            } text-white disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                            {isConnecting ? "Connecting..." : (isConnected ? "Connected" : "Connect")}
                        </button>
                    </div>
                </div>
                <div className="bg-blue-500 text-white text-xs font-mono px-4 py-1 flex justify-between">
                    <span>Server: {SOCKET_URL}</span>
                    {lastSocketError && <span>Last error: {lastSocketError}</span>}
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
