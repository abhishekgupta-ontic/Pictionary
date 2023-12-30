import React, { createContext, useContext, useState } from "react";

const ConnectionStateContext = createContext();

export const ConnectionStateProvider = ({ children }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [isCreated, setIsCreated] = useState(false);
    return (
        <ConnectionStateContext.Provider value={{ isConnected, setIsConnected, rooms, setRooms, isCreated, setIsCreated}}>
            {children}
        </ConnectionStateContext.Provider>
    );
};

export const useConnectionState = () => {
    return useContext(ConnectionStateContext);
};