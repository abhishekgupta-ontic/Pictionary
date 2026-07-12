import { socket } from "../socket.js";
import { useConnectionState } from "../ConnectionStateContext.jsx";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";

const StartGame = () => {
    const { isStarted, setIsStarted } = useConnectionState();
    const { roomName } = useConnectionState();
    const { playerName } = useConnectionState();
    const {hostName, setHostName} = useConnectionState();
    const { timer, setTimer } = useConnectionState();
    const [currWord, setCurrWord] = useState("");
    const [wordLength, setWordLength] = useState(0);
    const [guessProgress, setGuessProgress] = useState(null);
    const [roundSummary, setRoundSummary] = useState(null);

    useEffect(() => {
        socket.emit("getHostName", roomName);

        socket.on("getHostName", (hostName) => {
            setHostName(hostName);
        });

        socket.on("startGame", (timer) => {
            setIsStarted(true);
            setTimer(timer);
        });

        socket.on("endGame", (word) => {
            setIsStarted(false);
            setCurrWord("");
            setGuessProgress(null);
            if (hostName.turn !== socket.id) {
                Swal.fire({
                    title: 'Time Over',
                    html: `
                <div class="bg-yellow-100 p-4 rounded-md">
                    <p class="text-red-500 font-bold text-center">Guess Word: <span class="text-green-500 text-center">${word}</span></p>
                    ${
                        currWord
                            ? `<span class="text-green-500">You guessed it correctly!</span>`
                            : `<span class="text-red-500">Better luck next time!</span>`
                    }
                </div>
            `,
                    timer: 2000,
                    timerProgressBar: true,
                    showConfirmButton: false,
                    showCloseButton: false,
                    showCancelButton: false,
                    showDenyButton: false,
                    allowEscapeKey: false,
                    allowOutsideClick: false,
                    allowEnterKey: false,
                });
            }
            else {
                Swal.fire({
                    title: 'Time Over',
                    html: `
                    <div class="bg-yellow-100 p-4 rounded-md">
                        <p class="text-red-500 font-bold text-center">Now it&apos;s your time to guess.</p>
                    </div>
                    `,
                    timer: 2000,
                    timerProgressBar: true,
                    showConfirmButton: false,
                    showCloseButton: false,
                    showCancelButton: false,
                    showDenyButton: false,
                    allowEscapeKey: false,
                    allowOutsideClick: false,
                    allowEnterKey: false,
                });
            }
        });

        socket.on("guessProgress", (progress) => {
            setGuessProgress(progress);
        });

        socket.on("roundSummary", (summary) => {
            setRoundSummary(summary);
            Swal.fire({
                title: 'Round Summary',
                html: `
                    <div class="bg-blue-100 p-4 rounded-md">
                        <p class="text-blue-800 font-bold">Round ${summary.round}/${summary.totalRounds}</p>
                        <p class="text-red-500">Word was: <strong>${summary.word}</strong></p>
                    </div>
                `,
                timer: 1800,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        });

        socket.on("wordLength", (wordLength) => {
            setWordLength(wordLength);
        });

        socket.on("rightWord", (word) => {
            setCurrWord(word);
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
            socket.off("guessProgress");
            socket.off("wordLength");
            socket.off("rightWord");
        };
    }, [isStarted, timer, roomName]); // Include isStarted, timer, and roomName in the dependency array

    return (
        <div>
            {isStarted ? (
                <div>
                    <p className={`font-semibold text-lg text-${hostName.turn === socket.id ? 'green' : 'blue'}-500 whitespace-nowrap`}>
                        {hostName.turn === socket.id ? (
                            <span>Your word is: <span className="font-bold">{currWord}</span></span>
                        ) : (
                            <span>Correct word is: {currWord ? <span className="text-red-600"> {currWord} </span>: "_ ".repeat(wordLength)}</span>
                        )}
                    </p>
                    <p className={`font-bold text-${timer > 0 ? 'yellow' : 'red'}-500 whitespace-nowrap`}>
                        {timer > 0 ? `Time remaining: ${timer} seconds` : 'Game in progress'}
                    </p>
                    {guessProgress && (
                        <p className="font-semibold text-sm text-blue-700 whitespace-nowrap">
                            Guessed: {guessProgress.guessedCount}/{guessProgress.totalGuessers}
                        </p>
                    )}
                </div>
            ) : (
                hostName.turn === socket.id && !isStarted ? (
                    <button
                        className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
                        onClick={() => {
                            Swal.fire({
                                title: 'Enter a word',
                                input: 'text',
                                denyButtonText: 'Random🎲',
                                denyButtonColor: '#0096FF',
                                showDenyButton: true,
                                inputAttributes: {
                                    autocapitalize: 'off',
                                },
                                showCancelButton: true,
                                confirmButtonText: 'Start Game',
                                cancelButtonText: 'Cancel',
                                cancelButtonColor: '#d33',
                                confirmButtonColor: '#22c55e',
                                inputPlaceholder: 'Example: "Apple"',
                                preConfirm: (word) => {
                                    word = word.replace(/[^a-zA-Z]/g, '');
                                    if (!word) {
                                        Swal.showValidationMessage('Please enter a valid word to start the game');
                                    } else {
                                        setCurrWord(word);
                                        socket.emit('startGame', roomName, word);
                                    }
                                },
                                denyButtonClose: false,
                                preDeny: () => {
                                    socket.emit('randomWord', (word) => {
                                        Swal.getInput().value = word;
                                        setCurrWord(word);
                                    });
                                    return false;
                                },
                            });
                        }}
                    >
                        Start Game
                    </button>
                ) : (
                    <div>
                    <p className="font-bold text-gray-800 text-nowrap " style={{ whiteSpace: 'nowrap' }}>
                            Waiting for <span className="text-blue-600">{hostName.username}</span> to start the game
                        </p>
                        {roundSummary && (
                            <p className="text-sm text-gray-600 font-mono">
                                Last word: {roundSummary.word}
                            </p>
                        )}
                    </div>
                )
            )}
        </div>
    );
}

export default StartGame;
