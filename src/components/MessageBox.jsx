import { socket } from "../socket.js";
import React, { useEffect, useState } from 'react';
import { useConnectionState } from "../ConnectionStateContext.jsx";

const MessageBox = () => {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const { roomName, setRoomName } = useConnectionState();
    const { playerName, setPlayerName } = useConnectionState();

    useEffect(() => {
        socket.on("Join", (message) => {
            setMessages((messages) => [...messages, { content: message, type: 'join' }]);
        });
        socket.on("leave", (message) => {
            setMessages((messages) => [...messages, { content: message, type: 'leave' }]);
        });
        socket.on("recv-msg", (message, username) => {
            setMessages((messages) => [...messages, { content: `${username}: ${message}`, type: 'regular' }]);
        });
    }, []);

    function sendMessage() {
        socket.emit("send-msg", message, roomName, playerName);
        setMessage("");
    }

    return (
        <main>
            <div className="container mx-auto mt-8 max-w-md border rounded-md bg-green-500">
                <h1 className="text-3xl text-center font-mono text-black pt-3 pb-3 bg-red-500">Message</h1>
                <div className="relative overflow-x-auto max-h-60 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 rounded-md">
                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`border-b dark:border-gray-800 ${
                                msg.type === 'join' ? 'text-green-500' : (msg.type === 'leave' ? 'text-red-500' : 'text-black')
                            }`}
                        >
                            <span className="px-6 py-4 font-medium whitespace-nowrap font-mono text-xl">
                                🔥 {msg.content}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="container mx-auto mt-8 max-w-md border rounded-md bg-green-500">
                <input
                    className="border-2 border-gray-500 rounded-md p-2 m-2"
                    type="text"
                    placeholder="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />
                <button
                    onClick={sendMessage}
                    className="bg-green-500 text-white font-bold py-2 px-4 rounded-md hover:bg-green-400 focus:outline-none focus:ring focus:border-green-300"
                >
                    Send
                </button>
            </div>
        </main>
    );
}

export default MessageBox;
