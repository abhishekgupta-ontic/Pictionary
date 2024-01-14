import { socket } from "../socket.js";
import { useConnectionState } from "../ConnectionStateContext.jsx";
import { useEffect, useState } from "react";

const StartGame = () => {
    const { isStarted, setIsStarted } = useConnectionState();
    const { roomName } = useConnectionState();
    const { playerName } = useConnectionState();
    const {hostName, setHostName} = useConnectionState();
    const { timer, setTimer } = useConnectionState();
    const [currWord, setCurrWord] = useState("");
    const [wordLength, setWordLength] = useState(0);

    useEffect(() => {
        socket.emit("getHostName", roomName);

        socket.on("getHostName", (hostName) => {
            setHostName(hostName);
        });

        socket.on("startGame", (timer) => {
            setIsStarted(true);
            setTimer(timer);
        });

        socket.on("endGame", () => {
            setIsStarted(false);
        });

        socket.on("wordLength", (wordLength) => {
            setWordLength(wordLength);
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
            socket.off("wordLength");
        };
    }, [isStarted, timer, roomName]); // Include isStarted, timer, and roomName in the dependency array

    return (
        <div>
            {isStarted ? (
                <div>
                    <p className={`font-semibold text-lg text-${hostName.turn === socket.id ? 'green' : 'blue'}-500 whitespace-nowrap`}>
                        {/* if host is this user then show the word else show that word as  ___ as its length */}
                        {hostName.turn === socket.id ? <span>Your word is: <span className="font-bold">{currWord}</span></span> : `Correct word is: ${"_ ".repeat(wordLength)}`}
                    </p>
                    <p className={`font-bold text-${timer > 0 ? 'yellow' : 'red'}-500 whitespace-nowrap`}>
                        {timer > 0 ? `Time remaining: ${timer} seconds` : 'Game in progress'}
                    </p>
                </div>
            ) : (
                hostName.turn === socket.id && !isStarted ? (
                    <button
                        className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
                        onClick={() => {
                            let word = prompt("Enter a word");
                            word = word.replace(/[^a-zA-Z]/g, "");
                            if (word === "") {
                                alert("Please enter a valid word to start the game");
                                return;
                            }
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
