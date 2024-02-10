import MessageBox from "../components/MessageBox.jsx";
import LeaveRoom from "../components/LeaveRoom.jsx";
import PencilTool from "../components/canvas/PencilTool.jsx";
import Container from "../components/proCanvas/container.jsx";
import {socket} from "../socket.js";
import {useEffect, useState} from "react";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from "react-router-dom";

const Play = () => {
    const {setLeaderBoard} = useConnectionState();
    const {roomName} = useConnectionState();
    const {isConnected} = useConnectionState();

    const navigate = useNavigate();
    useEffect(() => {
        socket.on("wholeGameEnd", (users) => {
            setLeaderBoard(users);
            navigate(`/leaderboard/?room=${roomName}`, {replace: true});
        });
        if (!isConnected) {
            navigate("/", {replace: true});
        }
        return () => {
            socket.off("wholeGameEnd");
        };
    },[]);
    return (
        <main className="container mx-auto flex">
            {!isConnected && navigate("/", {replace: true})}
            {/*<PencilTool/>*/}
            <Container />
            <MessageBox/>
        </main>
    )
}
export default Play
