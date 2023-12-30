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
        console.log(`Joined Room ${name}`);
        res({code: 200, message: `Joined Room ${name}`});

        // client.to(name).emit("Output", `User ${username} joined room ${name}`, username);
        // console.log(`User ${username} joined room ${name}`);
    });

//     getRooms
    client.on("getRooms", (res) => {
        res([...rooms]);
    });
})

server.listen(3000, () => {
    console.log('listening on *:3000');
});