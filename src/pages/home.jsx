import {socket} from "../socket.js";
import {useEffect, useState} from "react";
import AvailableGames from "../components/AvailableGames.jsx";
import CreateRoom from "../components/CreateRoom.jsx";
import JoinRoom from "../components/JoinRoom.jsx";
import {useConnectionState} from "../ConnectionStateContext.jsx";

const Home = () => {
    const {isConnected, playerName, connectionStatus, lastSocketError} = useConnectionState();
    const {setIsStarted} = useConnectionState();
    const {setTimer} = useConnectionState();
    const {setRounds} = useConnectionState();

    useEffect(() => {
        setIsStarted(false);
        setTimer(0);
    })
    socket.on("roundDetails", (currRound, totalRounds) => {
        setRounds({totalRounds: totalRounds, currRound: currRound});
    });
    return (
        <main>
            {isConnected ? (
                <div>
                    <h1 className="text-4xl text-center mt-8 font-mono">
                        👋 Welcome to Pictionary! - {playerName}
                    </h1>
                    <AvailableGames/>
                    <CreateRoom/>
                    <JoinRoom/>
                </div>
            ) : (
                <div className="flex flex-col items-center">
                    <h1 className="text-4xl text-center mt-12 font-mono">
                        🔗 {connectionStatus === "connecting" || connectionStatus === "reconnecting" ? "Connecting to the server..." : "Please connect to the server to play 🎮"}
                    </h1>
                    {lastSocketError && (
                        <p className="mt-4 text-red-600 font-mono text-center max-w-2xl">
                            Last connection error: {lastSocketError}
                        </p>
                    )}
                    <img src="/istockphoto-1432965053-2048x2048.webp" className="w-full max-w-[50%] mt-10"
                         alt="Server Connection Image"/>
                </div>
            )}
        </main>
    );
};

export default Home;
