import {Link} from "react-router-dom";
import {socket} from "../socket.js";
import {useConnectionState} from "../ConnectionStateContext.jsx";

const NavBar = () => {
    const {isConnected, setIsConnected, playerName, setPlayerName} = useConnectionState();

    function handleConnect() {
        if (playerName === "") {
            alert("Please enter a player name");
            return;
        }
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
                                {/* CSS for player name when connected */}
                                <h1 className="text-2xl text-white font-mono">Username: {playerName}</h1>
                            </div>
                        ) : (
                            <input
                                className="border-2 border-gray-500 rounded-md p-2 m-2"
                                type="text"
                                placeholder="Player Name"
                                value={playerName}
                                onChange={(e) => setPlayerName(e.target.value)}
                            />
                        )}
                        <button
                            onClick={handleConnect}
                            className={`py-2 px-4 ${
                                isConnected ? "bg-red-500" : "bg-green-500"
                            } text-white rounded`}
                        >
                            {isConnected ? "Connected" : "Connect"}
                        </button>
                    </div>
                </div>
            </nav>
        </main>
    );
};

export default NavBar;
