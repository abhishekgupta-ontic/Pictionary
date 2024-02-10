import MessageBox from "../components/MessageBox.jsx";
import LeaveRoom from "../components/LeaveRoom.jsx";
import PencilTool from "../components/canvas/PencilTool.jsx";
import Container from "../components/proCanvas/container.jsx";
import {socket} from "../socket.js";
import {useEffect, useState} from "react";
import {useConnectionState} from "../ConnectionStateContext.jsx";
import {useNavigate} from "react-router-dom";
import {toast} from "react-toastify";

const Play = () => {
    const {setLeaderBoard} = useConnectionState();
    const {roomName, setRoomName} = useConnectionState();
    const {isConnected} = useConnectionState();
    const {playerName} = useConnectionState();
    const {isStarted, setIsStarted} = useConnectionState();
    const {timer, setTimer} = useConnectionState();

    const navigate = useNavigate();
    useEffect(() => {
        socket.on("wholeGameEnd", (users) => {
            setLeaderBoard(users);
            navigate(`/leaderboard/?room=${roomName}`, {replace: true});
        });
        if (!isConnected) {
            navigate("/", {replace: true});
        }
        window.onpopstate = () => {
            socket.emit("leaveRoom", roomName, playerName);
            setRoomName("");
            setIsStarted(false);
            setTimer(0);
            toast.success(`Left Room "${roomName}"`, {
                position: "top-center",
                autoClose: 1000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: true,
                progress: undefined,
                theme: "light",
            });
        };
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
