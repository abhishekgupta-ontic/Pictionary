import {socket} from "../socket.js";
import {useState} from "react";
import AvailableGames from "../components/AvailableGames.jsx";
import CreateRoom from "../components/CreateRoom.jsx";
import JoinRoom from "../components/JoinRoom.jsx";

const Home = () => {
    return (
            <main>
                <h1 className="text-4xl text-center mt-8 font-mono">
                    Welcome to Pictionary!
                </h1>
                <AvailableGames/>
                <CreateRoom/>
                <JoinRoom/>
            </main>
    )
}
export default Home
