const http = require('http')
const express = require('express')
const app = express()
const path = require('path')
const {Server} = require("socket.io")

const server = http.createServer(app)
const io = new Server(server, {
    cors: {
        origin: "*",
    }
})

const rooms = new Set();
rooms.add("room1");
rooms.add("room2");
rooms.add("room3");


io.on("connection", (client) => {
    console.log('Client connected...', client.id);

//     createGame
    client.on("createGame", (name, res) => {
        if (rooms.has(name)) {
            console.log(`Room ${name} already exists`);
            res({code: 400, message: `Room ${name} already exists`});
            return;
        }
        rooms.add(name);
        client.join(name);
        console.log(`Room ${name} created`);
        res({code: 200, message: `Room ${name} created`});

        io.emit("addToGameList", name);
    });

//     joinRoom
    client.on("joinRoom", (name, username, res) => {
        if (!rooms.has(name)) {
            console.log(`Room ${name} does not exist`);
            res({code: 404, message: `Room ${name} does not exist`});
            return;
        }

        client.join(name);
        console.log(`${username} Joined ${name}`);
        res({code: 200, message: `Joined Room ${name}`});

        io.to(name).emit("Join", `User ${username} joined`);
    });

//     leaveRoom
    client.on("leaveRoom", (name, username) => {
        client.leave(name);
        io.to(name).emit("leave", `User ${username} left `);
        console.log(`User ${username} left ${name}`);
    });

//     getRooms
    client.on("getRooms", (res) => {
        res([...rooms]);
    });

//    send-chat-message
    client.on("send-msg", (message, name, username) => {
        console.log(`User ${username} sent message ${message} to ${name}`);
        io.to(name).emit("recv-msg", message, username);
    });

//     draw
    client.on('draw', (data) => {
        console.log("draw");
        console.log(data);
        client.broadcast.emit('draw', data);
    });

//     clearCanvas
    client.on('clearCanvas', (name) => {
        console.log("clearCanvas");
        io.to(name).emit('clearCanvas');
    });
})

io.on("disconnect", (client) => {
    console.log('Client disconnected...', client.id);
});

server.listen(3000, () => {
    console.log('listening on *:3000');
});