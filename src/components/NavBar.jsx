import { Link } from "react-router-dom";
import {socket} from "../socket.js";
import {useState} from "react";
import { useConnectionState } from "../ConnectionStateContext.jsx";

const NavBar = () => {
    const { isConnected, setIsConnected } = useConnectionState();

    function handleConnect() {
        if (!isConnected) {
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
                <div className="container mx-auto flex justify-between items-center p-4">
                    <Link
                        to="/"
                        className="text-2xl text-white font-mono hover:underline"
                    >
                        Home
                    </Link>
                    <h1 className="text-4xl text-white font-mono">Pictionary</h1>
                    <button
                        onClick={handleConnect}
                        className={`py-2 px-4 ${
                            isConnected ? "bg-red-500" : "bg-green-500"
                        } text-white rounded`}
                    >
                        {isConnected ? "Connected" : "Connect"}
                    </button>
                </div>
            </nav>
        </main>
    );
};

export default NavBar;
