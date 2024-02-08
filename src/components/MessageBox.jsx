import {socket} from "../socket.js";
import React, {useEffect, useState} from 'react';
import {useConnectionState} from "../ConnectionStateContext.jsx";
import LeaveRoom from "./LeaveRoom.jsx";
import CurrUsers from "./currUsers.jsx";
import {useRef} from "react";

const MessageBox = () => {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const {roomName, setRoomName} = useConnectionState();
    const {playerName, setPlayerName} = useConnectionState();
    const {isStarted, setIsStarted} = useConnectionState();
    const {timer} = useConnectionState();
    const messagesEndRef = useRef(null);

    useEffect(() => {
        socket.on("Join", (message) => {
            setMessages((messages) => [...messages, {content: message, type: 'join'}]);
        });
        socket.on("leave", (message) => {
            setMessages((messages) => [...messages, {content: message, type: 'leave'}]);
        });
        socket.on("recv-msg", (message, username) => {
            setMessages((messages) => [...messages, {content: `${username}: ${message}`, type: 'regular'}]);
        });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    function sendMessage() {
        if (message.trim() === "") {
            return;
        }
        if (isStarted) {
            socket.emit("isGuessRight", roomName, playerName, message, timer);
            setMessage("");
            return;
        }
        socket.emit("send-msg", message, roomName, playerName);
        setMessage("");
    }

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <main className="container mx-auto max-w-md border rounded-md text-left bg-gradient-to-b from-gray-800 to-gray-700">
            <CurrUsers/>

            <div className="container mx-auto max-w-md border text-left bg-yellow-200">
                <h1 className="text-3xl text-center font-mono text-white pt-3 pb-3 bg-orange-500">Message</h1>
                <div
                    className="relative overflow-x-auto max-h-85 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 h-60">
                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`border-b dark:border-gray-800 ${
                                msg.type === 'join' ? 'text-green-500' : (msg.type === 'leave' ? 'text-red-500' : 'text-white')
                            }`}
                        >
            <span className="block p-1 text-wrap font-medium font-mono text-xl">
                {msg.content}
            </span>
                        </div>
                    ))}
                    <div ref={messagesEndRef}/>
                </div>

            </div>
            <div className="container max-w-md border">
                <input
                    className="border-2 border-gray-500 py-2 px-3 w-3/4"
                    type="text"
                    placeholder="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            if (message.trim() === "") {
                                return;
                            }

                            sendMessage();
                        }
                    }}
                />
                <button
                    onClick={sendMessage}
                    className="w-1/4 bg-green-500 text-white font-bold py-2 px-4 hover:bg-green-700 focus:outline-none focus:ring focus:border-green-300"
                >
                    Send
                </button>
            </div>
        </main>
    );
}

export default MessageBox;
