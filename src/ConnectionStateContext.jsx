import React, { createContext, useContext, useState } from "react";

const ConnectionStateContext = createContext();

export const ConnectionStateProvider = ({ children }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [isCreated, setIsCreated] = useState(false);
    const [playerName, setPlayerName] = useState("");
    const [roomName, setRoomName] = useState("");
    const [isStarted, setIsStarted] = useState(false);
    const [hostName, setHostName] = useState([]);
    const [leaderBoard, setLeaderBoard] = useState([]);
    const [timer, setTimer] = useState(0);
    const [rounds, setRounds] = useState([]);

    return (
        <ConnectionStateContext.Provider value={{ isConnected, setIsConnected, rooms, setRooms, isCreated, setIsCreated, playerName, setPlayerName, roomName, setRoomName, isStarted, setIsStarted, hostName, setHostName, leaderBoard, setLeaderBoard, timer, setTimer, rounds, setRounds}}>
            {children}
        </ConnectionStateContext.Provider>
    );
};

export const useConnectionState = () => {
    return useContext(ConnectionStateContext);
};