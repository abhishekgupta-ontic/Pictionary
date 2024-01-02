import { socket } from "../socket.js";
import { useConnectionState } from "../ConnectionStateContext.jsx";
import { useEffect, useState } from "react";

const StartGame = () => {
    const { isStarted, setIsStarted } = useConnectionState();
    const { roomName } = useConnectionState();
    const { playerName } = useConnectionState();
    const [hostName, setHostName] = useState([]);
    const [timer, setTimer] = useState(0);
    const [currWord, setCurrWord] = useState("");

    useEffect(() => {
        socket.emit("getHostName", roomName);

        socket.on("getHostName", (hostName) => {
            setHostName(hostName);
        });

        socket.on("startGame", () => {
            setIsStarted(true);
            setTimer(10);
        });

        socket.on("endGame", () => {
            setIsStarted(false);
        });

        const timerInterval = setInterval(() => {
            if (isStarted && timer > 0) {
                setTimer((prevTimer) => prevTimer - 1);
            }
        }, 1000);

        return () => {
            clearInterval(timerInterval);
            socket.off("startGame");
            socket.off("getHostName");
            socket.off("endGame");
        };
    }, [isStarted, timer, roomName]); // Include isStarted, timer, and roomName in the dependency array

    return (
        <div>
            {isStarted ? (
                <div>
                    <p className="font-bold text-gray-800 whitespace-nowrap">
                        {timer > 0 ? `Time remaining: ${timer} seconds` : 'Game in progress'}
                    </p>
                </div>
            ) : (
                hostName.socketId === socket.id && !isStarted ? (
                    <button
                        className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
                        onClick={() => {
                            const word = prompt("Enter a word");
                            setCurrWord(word);
                            socket.emit("startGame", roomName, word);
                        }}
                    >
                        Start Game
                    </button>
                ) : (
                    <div>
                        <p className="font-bold text-gray-800 text-nowrap " style={{ whiteSpace: 'nowrap' }}>
                            Waiting for <span className="text-blue-600">{hostName.username}</span> to start the game
                        </p>
                    </div>
                )
            )}
        </div>
    );
}

export default StartGame;
