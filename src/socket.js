import { io } from 'socket.io-client';

export const socket = io("https://pictionary-d0c1.onrender.com", {autoConnect: false});