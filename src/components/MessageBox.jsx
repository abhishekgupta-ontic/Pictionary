import {socket} from "../socket.js";
import React, {useEffect, useState} from 'react';
import {useConnectionState} from "../ConnectionStateContext.jsx";
import CurrUsers from "./currUsers.jsx";
import {useRef} from "react";

const MAX_LOCAL_MESSAGES = 80;
const MAX_MESSAGE_LENGTH = 160;

const MessageBox = () => {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [guessProgress, setGuessProgress] = useState(null);
    const {roomName} = useConnectionState();
    const {playerName} = useConnectionState();
    const {isStarted} = useConnectionState();
    const {timer} = useConnectionState();
    const messagesEndRef = useRef(null);

    const appendMessage = (nextMessage) => {
        setMessages((messages) => [...messages, {
            sentAt: new Date().toLocaleTimeString(),
            ...nextMessage,
        }].slice(-MAX_LOCAL_MESSAGES));
    };

    useEffect(() => {
        const handleJoin = (message) => {
            appendMessage({content: message, type: 'join'});
        };
        const handleLeave = (message) => {
            appendMessage({content: message, type: 'leave'});
        };
        const handleMessage = (message, username) => {
            const isSystemMessage = username === "📢" || username === "🚀";
            const isWarning = username === "⚠️";
            appendMessage({
                content: `${username}: ${message}`,
                type: isWarning ? 'warning' : (isSystemMessage ? 'system' : 'regular')
            });
        };
        const handleGuessProgress = (progress) => {
            setGuessProgress(progress);
            appendMessage({
                content: `${progress.guessedCount}/${progress.totalGuessers} players have guessed the word`,
                type: 'system'
            });
        };
        const handleRoundSummary = (summary) => {
            appendMessage({
                content: `Round ${summary.round}/${summary.totalRounds} ended. Word: ${summary.word}`,
                type: 'system'
            });
        };

        socket.on("Join", handleJoin);
        socket.on("leave", handleLeave);
        socket.on("recv-msg", handleMessage);
        socket.on("guessProgress", handleGuessProgress);
        socket.on("roundSummary", handleRoundSummary);

        return () => {
            socket.off("Join", handleJoin);
            socket.off("leave", handleLeave);
            socket.off("recv-msg", handleMessage);
            socket.off("guessProgress", handleGuessProgress);
        };
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    function sendMessage() {
        const nextMessage = message.trim();
        if (nextMessage === "") {
            return;
        }
        if (nextMessage.length > MAX_MESSAGE_LENGTH) {
            appendMessage({
                content: `⚠️ Messages are limited to ${MAX_MESSAGE_LENGTH} characters`,
                type: 'warning'
            });
            setMessage(nextMessage.slice(0, MAX_MESSAGE_LENGTH));
            return;
        }
        if (isStarted) {
            socket.emit("isGuessRight", roomName, playerName, nextMessage, timer);
            setMessage("");
            return;
        }
        socket.emit("send-msg", nextMessage, roomName, playerName);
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
                {guessProgress && (
                    <div className="bg-blue-100 text-blue-900 font-mono text-sm text-center py-2">
                        Guessed: {guessProgress.guessedCount}/{guessProgress.totalGuessers}
                    </div>
                )}
                <div
                    className="relative overflow-x-auto max-h-85 overflow-y-auto bg-gradient-to-b from-gray-800 to-gray-700 p-4 h-60">
                    {messages.map((msg, index) => (
                        <div
                            key={`${msg.sentAt}-${index}`}
                            className={`border-b dark:border-gray-800 ${
                                msg.type === 'join'
                                    ? 'text-green-500'
                                    : msg.type === 'leave'
                                        ? 'text-red-500'
                                        : msg.type === 'warning'
                                            ? 'text-yellow-300'
                                            : msg.type === 'system'
                                                ? 'text-blue-300'
                                                : 'text-white'
                            }`}
                        >
                            <span className="block p-1 text-wrap font-medium font-mono text-xl">
                                <span className="text-xs opacity-70 mr-2">{msg.sentAt}</span>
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
                    maxLength={MAX_MESSAGE_LENGTH + 20}
                    placeholder={isStarted ? "Guess the word" : "Message"}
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
                    disabled={message.trim() === ""}
                    className="w-1/4 bg-green-500 text-white font-bold py-2 px-4 hover:bg-green-700 focus:outline-none focus:ring focus:border-green-300 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    Send
                </button>
            </div>
        </main>
    );
}

export default MessageBox;
