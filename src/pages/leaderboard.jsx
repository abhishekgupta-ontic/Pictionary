import React, {useEffect} from 'react';
import {useConnectionState} from '../ConnectionStateContext.jsx';
import confetti from 'canvas-confetti';
import {useNavigate} from "react-router-dom";
import {socket} from "../socket";
const Leaderboard = () => {
    const {leaderBoard, setLeaderBoard} = useConnectionState();
    const {isConnected} = useConnectionState();
    const navigate = useNavigate();
    const getScore = (user) => parseInt(user.score, 10);
    const sortedLeaderboard = [...leaderBoard].sort((a, b) => getScore(b) - getScore(a));
    const currentPlayer = sortedLeaderboard.find((user) => user.socketId === socket.id);
    const totalScore = sortedLeaderboard.reduce((total, user) => total + getScore(user), 0);

    useEffect(() => {
        // Update the leaderboard
        // const fakedata = [
        //     {
        //         username: 'John',
        //         score: 100,
        //     },
        //     {
        //         username: 'Jane',
        //         score: 200,
        //     },
        //     {
        //         username: 'Jack',
        //         score: 300,
        //     },
        //     {
        //         username: 'Jill',
        //         score: 400,
        //         socketId: "socket.id"
        //
        //     }
        // ];
        // setLeaderBoard(fakedata);
        var end = Date.now() + (1.5 * 1000);

        const colors = ['#FFD700', '#FF4500', '#FF6347'];

        (function frame() {
            confetti({
                particleCount: 15,
                angle: 60,
                spread: 80,
                origin: {x: 0},
                colors: colors
            });
            confetti({
                particleCount: 15,
                angle: 120,
                spread: 80,
                origin: {x: 1},
                colors: colors
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }, []);

    return (
        <>
            {!isConnected && navigate("/", {replace: true})}
            <div className="leaderboard-container mx-auto mt-8 p-6 bg-white rounded-md shadow-md max-w-md">
                <h3 className="text-2xl font-bold mb-4 text-center">🏆 Leaderboard</h3>
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4 text-sm font-mono text-blue-900">
                    <p>Players: {sortedLeaderboard.length}</p>
                    <p>Total score: {totalScore}</p>
                    {currentPlayer && (
                        <p>Your score: {currentPlayer.score}</p>
                    )}
                </div>
                {sortedLeaderboard.length === 0 && (
                    <div className="text-center text-gray-600 font-mono py-6">
                        No leaderboard results were received.
                    </div>
                )}
                <ol className="space-y-2">
                    {sortedLeaderboard.map((user, index) => (
                        <li
                            key={index}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '1rem',
                                borderRadius: '0.375rem',
                                transition: 'transform 0.3s',
                                transformOrigin: 'center',
                                margin: '0.625rem 0',
                                background:
                                    index === 0
                                        ? '#ffd700' // Gold
                                        : index === 1
                                            ? '#c0c0c0' // Silver
                                            : index === 2
                                                ? '#cd7f32' // Bronze
                                                : '#f0f0f0', // Default color
                                border:
                                    user.socketId === socket.id
                                        ? '4px solid #4CAF50' // Highlight color for the current user
                                        : 'none',
                            }}
                            className="hover:scale-105"
                        >
                            {index === 0 && (
                                <span role="img" aria-label="medal">
                                🥇
                            </span>
                            )}
                            {index === 1 && (
                                <span role="img" aria-label="medal">
                                🥈
                            </span>
                            )}
                            {index === 2 && (
                                <span role="img" aria-label="medal">
                                🥉
                            </span>
                            )}
                            {index + 1 > 3 && (
                                <span role="img" aria-label="medal">
                                🏅
                            </span>
                            )}
                            <span className="text-lg font-semibold">
                                {user.username || "Unknown player"}
                                {user.socketId === socket.id && (
                                    <span className="block text-sm font-mono">You</span>
                                )}
                            </span>
                            <span className="text-xl">{getScore(user)} points</span>
                        </li>
                    ))}
                </ol>

            </div>
            <div className="text-xl flex items-center justify-center mt-5">
                <button
                    className="bg-blue-500 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-full flex items-center"
                    onClick={() => {
                        navigate('/');
                    }}
                >
                    <span className="mr-2" role="img" aria-label="home">🏠</span>
                    Back to Home
                </button>
            </div>
        </>
    );
};

export default Leaderboard;
