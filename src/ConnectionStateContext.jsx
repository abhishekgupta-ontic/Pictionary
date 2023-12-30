import React, { createContext, useContext, useState } from "react";

const ConnectionStateContext = createContext();

export const ConnectionStateProvider = ({ children }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [isCreated, setIsCreated] = useState(false);
    const [playerName, setPlayerName] = useState("");
    const [roomName, setRoomName] = useState("");

    return (
        <ConnectionStateContext.Provider value={{ isConnected, setIsConnected, rooms, setRooms, isCreated, setIsCreated, playerName, setPlayerName, roomName, setRoomName}}>
            {children}
        </ConnectionStateContext.Provider>
    );
};

export const useConnectionState = () => {
    return useContext(ConnectionStateContext);
};