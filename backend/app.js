const http = require('http')
const express = require('express')
const app = express()
const path = require('path');
const moment = require('moment');
const {Server} = require("socket.io")
const { words } = require('./word');
const redis = require('ioredis-rejson');
const dotenv = require('dotenv');
dotenv.config();

const redisClient = new redis({
    port: process.env.REDIS_PORT,
    host: process.env.REDIS_HOST,
    password: process.env.REDIS_PASSWORD,
});
redisClient.on('connect', () => {
    console.log('Connected to Redis Cloud successfully');
});

const server = http.createServer(app)
const io = new Server(server, {
    cors: {
        origin: "*",
    }
})

async function redisSetup() {
    try {
        await redisClient.json_set('users', '.', []);
        console.log("User Array Setup - Redis");
    }
    catch (e) {
        console.log(e);
    }
}
redisSetup();

const MAX_ROOM_NAME_LENGTH = 32;
const MAX_USERNAME_LENGTH = 24;
const MAX_PASSWORD_LENGTH = 40;
const MAX_PLAYERS_PER_ROOM = 8;
const MIN_ROUNDS = 1;
const MAX_ROUNDS = 10;
const MIN_TURN_SECONDS = 10;
const MAX_TURN_SECONDS = 180;

const normalizeRoomName = (name = "") => name.trim().replace(/\s+/g, " ").toLowerCase();
const normalizeUsername = (username = "") => username.trim().slice(0, MAX_USERNAME_LENGTH);
const normalizePassword = (password = "") => password.trim().slice(0, MAX_PASSWORD_LENGTH);
const normalizeNumber = (value, fallback, min, max) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) {
        return fallback;
    }
    return Math.min(Math.max(parsed, min), max);
};

const validateRoomName = (name) => {
    const normalizedName = normalizeRoomName(name);
    if (!normalizedName) {
        return {code: 400, message: "Room name cannot be empty"};
    }
    if (normalizedName.length > MAX_ROOM_NAME_LENGTH) {
        return {code: 400, message: `Room name cannot be longer than ${MAX_ROOM_NAME_LENGTH} characters`};
    }
    return null;
};

const validateUsername = (username) => {
    const normalizedUsername = normalizeUsername(username);
    if (!normalizedUsername) {
        return {code: 400, message: "Username cannot be empty"};
    }
    return null;
};

const toPublicRoom = (roomKey, roomJson) => ({
    name: roomJson.displayName || roomKey,
    roomKey,
    count: roomJson.count || 0,
    maxPlayers: roomJson.maxPlayers || MAX_PLAYERS_PER_ROOM,
    isPrivate: Boolean(roomJson.password),
    createdBy: roomJson.createdBy || "Unknown",
    lastActiveAt: roomJson.lastActiveAt || roomJson.createdAt
});

const touchRoom = async (roomKey) => {
    await redisClient.json_set(roomKey, '.lastActiveAt', new Date().toISOString());
};

io.on("connection", (client) => {
    console.log('Client connected...', client.id);

//  unique username
    async function addUser() {
        try {
            let users = await redisClient.json_get('users', '.');
            const username = normalizeUsername(client.handshake.auth.playerName);
            if (!username) {
                return false;
            }
            if (users.find(user => user.username === username)) {
                return false;
            }
            users.push({socketId: client.id, username: username});
            await redisClient.json_set('users', '.', users);
            console.log("Username added");
            return true;
        } catch (e) {
            console.log(e);
        }
    }
    (async () => {
        if (await addUser() === false) {
            io.to(client.id).emit("notUnique", () => {
                console.log("Username already exists");
            })
            client.disconnect();
            console.log("User disconnected...");
        }
    })();

//     createGame
    client.on("createGame", async (name, username, rounds, time, password, res) => {
        try {
            const roomNameError = validateRoomName(name);
            if (roomNameError) {
                res(roomNameError);
                return;
            }
            const usernameError = validateUsername(username);
            if (usernameError) {
                res(usernameError);
                return;
            }
            const roomKey = normalizeRoomName(name);
            const displayName = name.trim().slice(0, MAX_ROOM_NAME_LENGTH);
            const safeUsername = normalizeUsername(username);
            const safePassword = normalizePassword(password);
            const safeRounds = normalizeNumber(rounds, 3, MIN_ROUNDS, MAX_ROUNDS);
            const safeTime = normalizeNumber(time, 60, MIN_TURN_SECONDS, MAX_TURN_SECONDS);

            const roomJson = {
                "users": [{
                    "socketId": client.id,
                    "username": safeUsername,
                    "score": "0",
                    "kickVote": []
                }],
                "canvasState": {},
                "chat": [{}],
                "gameState": {
                    "turn": client.id,
                    "username": safeUsername,
                    "currentWord": "",
                    "userWhoGuessed": []
                },
                "kickedOutUsers": [],
                "count": 1,
                "turnRem": [client.id],
                "time": safeTime,
                "rounds": safeRounds,
                "currRound": 1,
                "password": safePassword,
                "createdAt": new Date().toISOString(),
                "lastActiveAt": new Date().toISOString(),
                "createdBy": safeUsername,
                "displayName": displayName,
                "maxPlayers": MAX_PLAYERS_PER_ROOM
            };

            const exists = await redisClient.exists(roomKey);
            if (exists) {
                console.log(`Room ${roomKey} already exists - redis`);
                res({code: 409, message: `Room ${displayName} already exists`});
                return;
            }

            await redisClient.json_set(roomKey, '.', roomJson);
            console.log(`Room ${roomKey} created - redis`);

            client.join(roomKey);
            res({code: 200, message: `Room ${displayName} created`, roomName: displayName, roomKey});

            io.to(client.id).emit("roundDetails", 1, safeRounds);

            io.emit("addToGameList", toPublicRoom(roomKey, roomJson));
            console.log(`Room ${roomKey} added to the game list.`);
        } catch (e) {
            console.error("Error creating room:", e);
            res({code: 500, message: `Internal Server Error`});
        }
    });

//     joinRoom
    client.on("joinRoom", async (name, username, password, res) => {
        try {
            const roomNameError = validateRoomName(name);
            if (roomNameError) {
                res(roomNameError);
                return;
            }
            const usernameError = validateUsername(username);
            if (usernameError) {
                res(usernameError);
                return;
            }
            const roomKey = normalizeRoomName(name);
            const safeUsername = normalizeUsername(username);
            const safePassword = normalizePassword(password);
            const exists = await redisClient.exists(roomKey);
            if (!exists) {
                console.log(`Room ${roomKey} does not exist - redis`);
                res({code: 404, message: `Room "${name}" doesn't exists.`});
                return;
            }
            let roomPassword = await redisClient.json_get(roomKey, '.password');
            if (roomPassword !== "")
            {
                if (roomPassword !== safePassword) {
                    console.log(`Room ${roomKey} password is incorrect - redis`);
                    res({code: 404, message: `Password is incorrect for Room "${name}".`})
                    return;
                }
            }
            const users = await redisClient.json_get(roomKey, '.users');
            if (users.length >= MAX_PLAYERS_PER_ROOM) {
                res({code: 409, message: `Room "${name}" is full.`});
            }
            const user = users.find(user => user.username === safeUsername);

            const currRound = await redisClient.json_get(roomKey, '.currRound');
            const rounds = await redisClient.json_get(roomKey, '.rounds');
            io.to(client.id).emit("roundDetails", currRound, rounds);

            if (user) {
                console.log(`${safeUsername} Joined ${roomKey} - redis`);
                res({code: 200, message: `Joined Room ${name}`, roomName: name, roomKey});
                client.emit("draw", await redisClient.json_get(roomKey, '.canvasState'));
                return;
            }

            const kickedOutUsers = await redisClient.json_get(roomKey, '.kickedOutUsers');
            if (kickedOutUsers.includes(client.id)) {
                console.log(`Room ${roomKey} kicked out - redis`);
                res({code: 404, message: `You are kicked out from Room "${name}".`});
                return;
            }
            await redisClient.json_arrappend(roomKey, '.users', {
                "socketId": client.id,
                "username": safeUsername,
                "score": "0",
                "kickVote": []
            });

            await redisClient.json_arrappend(roomKey, '.turnRem', client.id);
            await touchRoom(roomKey);

            console.log(`${safeUsername} Joined ${roomKey} - redis`);

            client.join(roomKey);
            res({code: 200, message: `Joined Room ${name}`, roomName: name, roomKey});

            io.to(roomKey).emit("Join", `👋🏻 ${safeUsername} joined`);
            client.emit("draw", await redisClient.json_get(roomKey, '.canvasState'));
            await redisClient.json_numincrby(roomKey, '.count', 1);
        } catch (e) {
            console.error("Error joining room:", e);
            res({code: 500, message: `Internal Server Error`});
        }
    });

//     leaveRoom
    client.on("leaveRoom", async (name, username) => {
        try {
            const roomKey = normalizeRoomName(name);
            if (!roomKey) {
                return;
            }
            let roomJson = await redisClient.json_get(roomKey, '.');
            if (!roomJson) {
                return;
            }
            const safeUsername = normalizeUsername(username);

            if (roomJson.turnRem.includes(client.id)) {
                console.log("turn taken");
                roomJson.turnRem = roomJson.turnRem.filter(id => id !== client.id);
            }

            const idxOfUser = roomJson.users.findIndex(user => user.socketId === client.id);
            roomJson.users = roomJson.users.filter(user => user.socketId !== client.id);

            if (roomJson.gameState.turn === client.id && roomJson.gameState.currentWord === "") {
                roomJson.gameState = {
                    turn: roomJson.users[Math.min(idxOfUser, roomJson.users.length - 1)]?.socketId,
                    username: roomJson.users[Math.min(idxOfUser, roomJson.users.length - 1)]?.username,
                    currentWord: "",
                    userWhoGuessed: roomJson.gameState.userWhoGuessed
                };
                io.to(roomKey).emit("getHostName", roomJson.gameState);
                console.log(`User ${safeUsername}'s turn was reassigned.`);
            }

            roomJson.lastActiveAt = new Date().toISOString();
            await redisClient.json_set(roomKey, '.', roomJson);

            console.log(`Room state after ${safeUsername} left:`, await redisClient.json_get(roomKey, '.'));
            client.leave(roomKey);
            console.log(`User ${safeUsername} left ${roomKey}`);
            io.to(roomKey).emit("leave", `🏃 ${safeUsername} left`);
            io.to(roomKey).emit("getPlayerList", roomJson.users);
            await redisClient.json_numincrby(roomKey, '.count', -1);
            if (await redisClient.json_get(roomKey, '.count') === 0) {
                await redisClient.del(roomKey);
                io.emit("removeFromGameList", roomKey);
                console.log("game deleted at " + roomKey);
            }
        } catch (e) {
            console.error("Error leaving room:", e);
        }
    });


//     getRooms
    client.on("getRooms", async (res) => {
        try {
            let roomKeys = await redisClient.keys('*');
            const roomPromises = roomKeys.map(async (room) => {
                if (room !== 'users') {
                    const roomJson = await redisClient.json_get(room, '.');
                    if (!roomJson || !Array.isArray(roomJson.users)) {
                        return;
                    }
                    if (!roomJson.maxPlayers) {
                        roomJson.maxPlayers = MAX_PLAYERS_PER_ROOM;
                        roomJson.displayName = roomJson.displayName || room;
                        await redisClient.json_set(room, '.', roomJson);
                    }
                    return toPublicRoom(room, roomJson);
                }
            });

            const rooms = (await Promise.all(roomPromises)).filter(room => room); // Filter out undefined rooms
            res(rooms);
        } catch (e) {
            console.log(e);
            res([]);
        }
    });

//    send-chat-message
    client.on("send-msg", (message, name, username) => {
        const roomKey = normalizeRoomName(name);
        const safeUsername = normalizeUsername(username);
        if (!roomKey || !safeUsername || !message) {
            return;
        }
        console.log(`User ${safeUsername} sent message ${message} to ${roomKey}`);
        touchRoom(roomKey);
        io.to(roomKey).emit("recv-msg", message, safeUsername);
    });

//     draw
    client.on('draw', async (data, username, name) => {
        try {
            const roomKey = normalizeRoomName(name);
            // console.log(data);
            const turn = await redisClient.json_get(roomKey, '.gameState.turn');
            if (turn !== client.id) {
                console.log("Not your turn");
                return;
            }

            client.broadcast.to(roomKey).emit('draw', data, username);
            await redisClient.json_set(roomKey, '.canvasState', data);
            await touchRoom(roomKey);
        } catch (e) {
            console.log(e);
        }
    });

//     clearCanvas
    client.on('clearCanvas', async (name, username) => {
        try {
            const roomKey = normalizeRoomName(name);
            const turn = await redisClient.json_get(roomKey, '.gameState.turn');
            if (turn !== client.id) {
                console.log("Not your turn");
                return;
            }
            console.log("clearCanvas");
            io.to(roomKey).emit('clearCanvas');
            await redisClient.json_set(roomKey, '.canvasState', {});
            await touchRoom(roomKey);
        } catch (e) {
            console.log(e);
        }
    });

//     getPlayerList & Stats
    client.on("getPlayerList", async (name) => {
        try {
            const roomKey = normalizeRoomName(name);
            const roomJson = await redisClient.json_get(roomKey, '.users');
            io.to(roomKey).emit("getPlayerList", roomJson);
        } catch (e) {
            console.log(e);
        }
    })

//     getHost name
    client.on("getHostName", async (name) => {
        try {
            const roomKey = normalizeRoomName(name);
            let host = await redisClient.json_get(roomKey, '.gameState');
            host = {turn: host.turn, username: host.username};
            io.to(roomKey).emit("getHostName", host);
        } catch (e) {
            console.log(e);
        }
    })

//     startGame
    client.on("startGame", async (name, word) => {
        try {
            const roomKey = normalizeRoomName(name);
            let turnTaken = await redisClient.json_get(roomKey, '.turnRem');
            turnTaken = turnTaken.filter(id => id !== client.id);
            await redisClient.json_set(roomKey, '.turnRem', turnTaken);
            console.log(await redisClient.json_get(roomKey, '.turnRem'));
            // await redisClient.json_set(name, '.gameState.turn', client.id);
            // console.log(await redisClient.json_get(name, '.gameState'));

            await redisClient.json_set(roomKey, '.gameState.currentWord', word);
            await redisClient.json_arrappend(roomKey, '.gameState.userWhoGuessed', client.id);
            await touchRoom(roomKey);

            io.to(roomKey).emit('clearCanvas');
            await redisClient.json_set(roomKey, '.canvasState', {});
            const timer = await redisClient.json_get(roomKey, '.time');
            io.to(roomKey).emit("startGame", timer);
            io.to(roomKey).emit("wordLength", word.length);
            io.to(roomKey).emit("recv-msg", `Game started`, "🚀");
            console.log("game started at " + roomKey);

            let currRound = await redisClient.json_get(roomKey, '.currRound');
            let totalRounds = await redisClient.json_get(roomKey, '.rounds');

            setTimeout(async () => {
                io.to(roomKey).emit("endGame", word);
                // io.to(name).emit("recv-msg", `Game ended - The Word was ${word}`, "📢");

                // clear canvas
                io.to(roomKey).emit('clearCanvas');
                await redisClient.json_set(roomKey, '.canvasState', {});
                let roomJson = await redisClient.json_get(roomKey, '.');
                io.to(roomKey).emit("getPlayerList", roomJson.users);

                console.log(turnTaken);
                if (turnTaken.length === 0) {
                    if (currRound + 1 > totalRounds) {
                        io.to(roomKey).emit("wholeGameEnd", roomJson.users);
                        await redisClient.del(roomKey);
                        io.emit("removeFromGameList", roomKey);
                        console.log("game deleted at " + roomKey);
                        return;
                    }
                    currRound += 1;
                    await redisClient.json_set(roomKey, '.currRound', currRound);
                    io.to(roomKey).emit("roundDetails", currRound, totalRounds);
                    await redisClient.json_set(roomKey, '.turnRem', roomJson.users.map(user => user.socketId));
                }
                console.log("Jay Sabva");
                // change turn to next player

                const currTurn = roomJson.gameState.turn;
                const currIdx = roomJson.users.findIndex(user => user.socketId === currTurn);
                const nextIdx = (currIdx + 1) % roomJson.users.length;
                const nextTurn = {
                    turn: roomJson.users[nextIdx].socketId,
                    username: roomJson.users[nextIdx].username,
                    currentWord: "",
                    userWhoGuessed: []
                };
                await redisClient.json_set(roomKey, '.gameState', nextTurn);
                io.to(roomKey).emit("getHostName", nextTurn);

                // const currTurn = await redisClient.json_get(name, '.gameState.turn');
                // const currIdx = users.findIndex(user => user.socketId === currTurn);
                // const nextIdx = (currIdx + 1) % users.length;
                // const nextTurn = users[nextIdx].socketId;
                // const nextUsername = users[nextIdx].username;
                // const newTurn = {turn: nextTurn, username: nextUsername, currentWord: ""};
                // await redisClient.json_set(name, '.gameState', newTurn);
                // io.to(name).emit("getHostName", newTurn);
                //
                // await redisClient.json_set(name, '.gameState.userWhoGuessed', []);

                console.log("Jay Sabva");
                await touchRoom(roomKey);
                console.log("game ended at " + roomKey);
            }, timer * 1000);

        } catch (e) {
            console.log(e);
        }
    })

//     isGuessRight
    client.on("isGuessRight", async (name, username, word, timer) => {
        try {
            const roomKey = normalizeRoomName(name);
            const safeUsername = normalizeUsername(username);
            const currWord = await redisClient.json_get(roomKey, '.gameState.currentWord');
            const userWhoGuessed = await redisClient.json_get(roomKey, '.gameState.userWhoGuessed');
            if (currWord.toLowerCase() === word.toLowerCase()) {
                if (userWhoGuessed.includes(client.id)) {
                    console.log("already guessed");
                    return;
                }
                const joy = ["🥳", "🎊", "🔥", "🎉", "💥", "🎇", "🎆", "🎯"];
                const randomIndex = Math.floor(Math.random() * joy.length);
                const randomJoy = joy[randomIndex];

                io.to(client.id).emit("rightWord", currWord);
                io.to(roomKey).emit("recv-msg", `${randomJoy} ${safeUsername} guessed the word correctly`, "📢");

                let roomJson = await redisClient.json_get(roomKey, '.');
                // update score
                roomJson.users = roomJson.users.map(user => {
                    if (user.socketId === client.id) {
                        user.score = parseInt(user.score) + timer;
                    }
                    return user;
                });
                await redisClient.json_set(roomKey, '.users', roomJson.users);
                await redisClient.json_arrappend(roomKey, '.gameState.userWhoGuessed', client.id);
                await touchRoom(roomKey);
                console.log("right");
            }
            else {
                const distance = levenshtein_distance(currWord.toLowerCase(), word.toLowerCase());
                if (userWhoGuessed.includes(client.id) && distance <= 1) {
                    console.log("already guessed");
                    return;
                }
                if (distance <= 1) {
                    io.to(roomKey).emit("recv-msg", `${safeUsername} is so close to the word`, "📢");
                    return;
                }
                io.to(roomKey).emit("recv-msg", word, safeUsername);
            }
        } catch (e) {
            console.log(e);
        }
    })

//     kickVote
    client.on("kickVote", async (name, player, username) => {
        try {
            const roomKey = normalizeRoomName(name);
            const safeUsername = normalizeUsername(username);
            let roomJson = await redisClient.json_get(roomKey, '.');
            const user = roomJson.users.find(user => (user.socketId === player.socketId));

            if (user.kickVote.includes(client.id)) {
                console.log("already voted");
                return;
            }
            user.kickVote.push(client.id);
            if (user.kickVote.length >= Math.floor((roomJson.users.length / 3) * 2)) {
                if (roomJson.turnRem.includes(player.socketId)) {
                    console.log("turn taken");
                    roomJson.turnRem = roomJson.turnRem.filter(id => id !== player.socketId);
                }
                io.to(player.socketId).emit("wholeGameEnd", roomJson.users);
                const idxOfUser = roomJson.users.findIndex(user => user.socketId === player.socketId);
                const newUsers = roomJson.users.filter(user => user.socketId !== player.socketId);
                roomJson.users = newUsers;
                io.to(roomKey).emit("getPlayerList", roomJson.users);
                roomJson.lastActiveAt = new Date().toISOString();
                await redisClient.json_set(roomKey, '.', roomJson);

                if (roomJson.gameState.turn === player.socketId && roomJson.gameState.currentWord === "") {
                    const newTurn = {
                        turn: newUsers[Math.min(idxOfUser, newUsers.length - 1)]?.socketId,
                        username: newUsers[Math.min(idxOfUser, newUsers.length - 1)]?.username,
                        currentWord: "",
                        userWhoGuessed: roomJson.gameState.userWhoGuessed
                    };
                    await redisClient.json_set(roomKey, '.gameState', newTurn);
                    io.to(roomKey).emit("getHostName", newTurn);
                }

                io.to(roomKey).emit("recv-msg", `${safeUsername} voted to kick ${player.username} (${user.kickVote.length} / ${Math.floor(((roomJson.users.length + 1) / 3) * 2)})`, "📢");
                io.sockets.sockets.get(player.socketId).leave(roomKey);
                io.to(roomKey).emit("leave", `🏌️ ${player.username} has been Kicked Out`);
                roomJson.users = roomJson.users.filter(user => user.socketId !== player.socketId);
                await redisClient.json_set(roomKey, '.users', roomJson.users);
                await redisClient.json_numincrby(roomKey, '.count', -1);
                console.log("Kicked " + player.username);
                await redisClient.json_arrappend(roomKey, '.kickedOutUsers', player.socketId);
                return;
            }
            io.to(roomKey).emit("recv-msg", `${safeUsername} voted to kick ${player.username} (${user.kickVote.length} / ${Math.floor((roomJson.users.length / 3) * 2)})`, "📢")
            await redisClient.json_set(roomKey, '.users', roomJson.users);
            await touchRoom(roomKey);
            console.log("kick vote");
        } catch (e) {
            console.log(e);

        }
    })

//     isPrivate
    client.on("isPrivate", async (name, res) => {
        try {
            const roomNameError = validateRoomName(name);
            if (roomNameError) {
                res(-1);
            }
            const roomKey = normalizeRoomName(name);
            const roomPassword = await redisClient.json_get(roomKey, '.password');
            if (roomPassword === null)
                res(-1);

            res(roomPassword !== "");
        } catch (e) {
            console.log(e);
        }
    })

//     randomWord From Server
    client.on("randomWord", async (res) => {
        try {
            console.log("randomWord");
            const randomIndex = Math.floor(Math.random() * words.length);
            res(words[randomIndex]);
        } catch (e) {
            console.log(e);
        }
    })

//     disconnect
    client.on("disconnect", async () => {
        try {
            let users = await redisClient.json_get('users', '.');
            users = users.filter(user => user.socketId !== client.id);
            await redisClient.json_set('users', '.', users);
            console.log("Client disconnected...", client.id);
        } catch (e) {
            console.log(e);
        }
    });
})

io.on("disconnect", (client) => {
    console.log('Client disconnected...', client.id);
});

setInterval(async () => {
    try {
        console.log("checking for old games");
        let roomKeys = await redisClient.keys('*');
        const roomPromises = roomKeys.map(async (room) => {
            if (room != 'users') {
                const createdAt = await redisClient.json_get(room, '.createdAt');
                const diff = moment().diff(createdAt, 'minutes');
                if (diff >= 10) {
                    const users = await redisClient.json_get(room, '.users');
                    io.to(room).emit("wholeGameEnd", users);
                    await redisClient.del(room);
                    io.emit("removeFromGameList", room);
                    console.log("game deleted at " + room);
                }
            }
        });
        await Promise.all(roomPromises);
    } catch (e) {
        console.log(e);
    }
}, 300000);

const levenshtein_distance = (currWord, word) => {
    const m = currWord.length;
    const n = word.length;

    if (m === 0) return n;
    if (n === 0) return m;

    const dp = Array(2).fill(0).map(() => Array(n + 1).fill(0));

    for (let j = 0; j <= n; j++) {
        dp[0][j] = j;
    }

    for (let i = 1; i <= m; i++) {
        dp[i % 2][0] = i;

        for (let j = 1; j <= n; j++) {
            const cost = currWord[i - 1] === word[j - 1] ? 0 : 1;
            dp[i % 2][j] = Math.min(
                dp[(i - 1) % 2][j] + 1,    // Deletion
                dp[i % 2][j - 1] + 1,       // Insertion
                dp[(i - 1) % 2][j - 1] + cost // Substitution
            );
        }
    }

    return dp[m % 2][n];
};
server.listen(3000, () => {
    console.log('listening on *:3000');
});
