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

const MAX_CHAT_MESSAGE_LENGTH = 160;
const MAX_CHAT_HISTORY = 60;
const CHAT_RATE_WINDOW_MS = 3000;
const CHAT_RATE_LIMIT = 5;
const chatRateLimit = new Map();

const normalizeChatMessage = (message = "") => message.trim().slice(0, MAX_CHAT_MESSAGE_LENGTH);

const isChatRateLimited = (socketId) => {
    const now = Date.now();
    const bucket = chatRateLimit.get(socketId) || {startedAt: now, count: 0};
    if (now - bucket.startedAt > CHAT_RATE_WINDOW_MS) {
        bucket.startedAt = now;
        bucket.count = 0;
    }
    bucket.count += 1;
    chatRateLimit.set(socketId, bucket);
    return bucket.count > CHAT_RATE_LIMIT;
};

const appendChatHistory = async (roomName, username, message, type = "regular") => {
    const roomJson = await redisClient.json_get(roomName, '.');
    const chat = Array.isArray(roomJson.chat) ? roomJson.chat : [];
    chat.push({
        username,
        message,
        type,
        sentAt: new Date().toISOString()
    });
    roomJson.chat = chat.slice(-MAX_CHAT_HISTORY);
    await redisClient.json_set(roomName, '.', roomJson);
};

io.on("connection", (client) => {
    console.log('Client connected...', client.id);

//  unique username
    async function addUser() {
        try {
            let users = await redisClient.json_get('users', '.');
            if (users.find(user => user.username === client.handshake.auth.playerName)) {
                return false;
            }
            users.push({socketId: client.id, username: client.handshake.auth.playerName});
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
            const roomJson = {
                "users": [{
                    "socketId": client.id,
                    "username": username,
                    "score": "0",
                    "kickVote": []
                }],
                "canvasState": {},
                "chat": [],
                "gameState": {
                    "turn": client.id,
                    "username": username,
                    "currentWord": "",
                    "userWhoGuessed": []
                },
                "kickedOutUsers": [],
                "count": 1,
                "turnRem": [client.id],
                "time": parseInt(time),
                "rounds": parseInt(rounds),
                "currRound": 1,
                "password": password,
                "createdAt": new Date().toISOString()
            };

            const exists = await redisClient.exists(name);
            if (exists) {
                console.log(`Room ${name} already exists - redis`);
                res({code: 400, message: `Room ${name} already exists`});
                return;
            }

            await redisClient.json_set(name, '.', roomJson);
            console.log(`Room ${name} created - redis`);

            client.join(name);
            res({code: 200, message: `Room ${name} created`});

            io.to(client.id).emit("roundDetails", 1, rounds);

            io.emit("addToGameList", {name: name, count: 1, isPrivate: password !== ""});
            console.log(`Room ${name} added to the game list.`);
        } catch (e) {
            console.error("Error creating room:", e);
            res({code: 500, message: `Internal Server Error`});
        }
    });

//     joinRoom
    client.on("joinRoom", async (name, username, password, res) => {
        try {
            const exists = await redisClient.exists(name);
            if (!exists) {
                console.log(`Room ${name} does not exist - redis`);
                res({code: 404, message: `Room "${name}" doesn't exists.`});
                return;
            }
            let roomPassword = await redisClient.json_get(name, '.password');
            if (roomPassword !== "")
            {
                if (roomPassword !== password) {
                    console.log(`Room ${name} password is incorrect - redis`);
                    res({code: 404, message: `Password is incorrect for Room "${name}".`})
                    return;
                }
            }
            const users = await redisClient.json_get(name, '.users');
            const user = users.find(user => user.username === username);

            const currRound = await redisClient.json_get(name, '.currRound');
            const rounds = await redisClient.json_get(name, '.rounds');
            io.to(client.id).emit("roundDetails", currRound, rounds);

            if (user) {
                console.log(`${username} Joined ${name} - redis`);
                res({code: 200, message: `Joined Room ${name}`});
                client.emit("draw", await redisClient.json_get(name, '.canvasState'));
                return;
            }

            const kickedOutUsers = await redisClient.json_get(name, '.kickedOutUsers');
            if (kickedOutUsers.includes(client.id)) {
                console.log(`Room ${name} kicked out - redis`);
                res({code: 404, message: `You are kicked out from Room "${name}".`});
                return;
            }
            await redisClient.json_arrappend(name, '.users', {
                "socketId": client.id,
                "username": username,
                "score": "0",
                "kickVote": []
            });

            await redisClient.json_arrappend(name, '.turnRem', client.id);

            console.log(`${username} Joined ${name} - redis`);

            client.join(name);
            res({code: 200, message: `Joined Room ${name}`});

            io.to(name).emit("Join", `👋🏻 ${username} joined`);
            await appendChatHistory(name, "👋🏻", `${username} joined`, "join");
            client.emit("draw", await redisClient.json_get(name, '.canvasState'));
            await redisClient.json_numincrby(name, '.count', 1);
        } catch (e) {
            console.error("Error joining room:", e);
            res({code: 500, message: `Internal Server Error`});
        }
    });

//     leaveRoom
    client.on("leaveRoom", async (name, username) => {
        try {
            let roomJson = await redisClient.json_get(name, '.');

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
                io.to(name).emit("getHostName", roomJson.gameState);
                console.log(`User ${username}'s turn was reassigned.`);
            }

            await redisClient.json_set(name, '.', roomJson);

            console.log(`Room state after ${username} left:`, await redisClient.json_get(name, '.'));
            client.leave(name);
            console.log(`User ${username} left ${name}`);
            io.to(name).emit("leave", `🏃 ${username} left`);
            await appendChatHistory(name, "🏃", `${username} left`, "leave");
            io.to(name).emit("getPlayerList", roomJson.users);
            await redisClient.json_numincrby(name, '.count', -1);
            if (await redisClient.json_get(name, '.count') === 0) {
                await redisClient.del(name);
                io.emit("removeFromGameList", name);
                console.log("game deleted at " + name);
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
                    const count = await redisClient.json_get(room, '.count');
                    const isPrivate = await redisClient.json_get(room, '.password') !== "";
                    return { name: room, count: count, isPrivate: isPrivate };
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
    client.on("send-msg", async (message, name, username) => {
        try {
            const safeMessage = normalizeChatMessage(message);
            if (!safeMessage) {
                return;
            }
            if (isChatRateLimited(client.id)) {
                io.to(client.id).emit("recv-msg", "You are sending messages too quickly", "⚠️");
                return;
            }
            if (message.length > MAX_CHAT_MESSAGE_LENGTH) {
                io.to(client.id).emit("recv-msg", `Messages are limited to ${MAX_CHAT_MESSAGE_LENGTH} characters`, "⚠️");
                return;
            }
            console.log(`User ${username} sent message ${safeMessage} to ${name}`);
            await appendChatHistory(name, username, safeMessage);
            io.to(name).emit("recv-msg", safeMessage, username);
        } catch (e) {
            console.log(e);
        }
    });

//     draw
    client.on('draw', async (data, username, name) => {
        try {
            // console.log(data);
            const turn = await redisClient.json_get(name, '.gameState.turn');
            if (turn !== client.id) {
                console.log("Not your turn");
                return;
            }

            client.broadcast.to(name).emit('draw', data, username);
            await redisClient.json_set(name, '.canvasState', data);
        } catch (e) {
            console.log(e);
        }
    });

//     clearCanvas
    client.on('clearCanvas', async (name, username) => {
        try {
            const turn = await redisClient.json_get(name, '.gameState.turn');
            if (turn !== client.id) {
                console.log("Not your turn");
                return;
            }
            console.log("clearCanvas");
            io.to(name).emit('clearCanvas');
            await redisClient.json_set(name, '.canvasState', {});
        } catch (e) {
            console.log(e);
        }
    });

//     getPlayerList & Stats
    client.on("getPlayerList", async (name) => {
        try {
            const roomJson = await redisClient.json_get(name, '.users');
            io.to(name).emit("getPlayerList", roomJson);
        } catch (e) {
            console.log(e);
        }
    })

//     getHost name
    client.on("getHostName", async (name) => {
        try {
            let host = await redisClient.json_get(name, '.gameState');
            host = {turn: host.turn, username: host.username};
            io.to(name).emit("getHostName", host);
        } catch (e) {
            console.log(e);
        }
    })

//     startGame
    client.on("startGame", async (name, word) => {
        try {
            let turnTaken = await redisClient.json_get(name, '.turnRem');
            turnTaken = turnTaken.filter(id => id !== client.id);
            await redisClient.json_set(name, '.turnRem', turnTaken);
            console.log(await redisClient.json_get(name, '.turnRem'));
            // await redisClient.json_set(name, '.gameState.turn', client.id);
            // console.log(await redisClient.json_get(name, '.gameState'));

            await redisClient.json_set(name, '.gameState.currentWord', word);
            await redisClient.json_arrappend(name, '.gameState.userWhoGuessed', client.id);

            io.to(name).emit('clearCanvas');
            await redisClient.json_set(name, '.canvasState', {});
            const timer = await redisClient.json_get(name, '.time');
            io.to(name).emit("startGame", timer);
            io.to(name).emit("wordLength", word.length);
            io.to(name).emit("recv-msg", `Game started`, "🚀");
            await appendChatHistory(name, "🚀", "Game started", "system");
            console.log("game started at " + name);

            let currRound = await redisClient.json_get(name, '.currRound');
            let totalRounds = await redisClient.json_get(name, '.rounds');

            setTimeout(async () => {
                io.to(name).emit("endGame", word);
                io.to(name).emit("roundSummary", {
                    word,
                    round: currRound,
                    totalRounds,
                    remainingTurns: turnTaken.length
                });
                // io.to(name).emit("recv-msg", `Game ended - The Word was ${word}`, "📢");

                // clear canvas
                io.to(name).emit('clearCanvas');
                await redisClient.json_set(name, '.canvasState', {});
                let roomJson = await redisClient.json_get(name, '.');
                io.to(name).emit("getPlayerList", roomJson.users);

                console.log(turnTaken);
                if (turnTaken.length === 0) {
                    if (currRound + 1 > totalRounds) {
                        io.to(name).emit("wholeGameEnd", roomJson.users);
                        await redisClient.del(name);
                        io.emit("removeFromGameList", name);
                        console.log("game deleted at " + name);
                        return;
                    }
                    currRound += 1;
                    await redisClient.json_set(name, '.currRound', currRound);
                    io.to(name).emit("roundDetails", currRound, totalRounds);
                    await redisClient.json_set(name, '.turnRem', roomJson.users.map(user => user.socketId));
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
                await redisClient.json_set(name, '.gameState', nextTurn);
                io.to(name).emit("getHostName", nextTurn);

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
                console.log("game ended at " + name);
            }, timer * 1000);

        } catch (e) {
            console.log(e);
        }
    })

//     isGuessRight
    client.on("isGuessRight", async (name, username, word, timer) => {
        try {
            const guess = normalizeChatMessage(word);
            if (!guess) {
                return;
            }
            if (isChatRateLimited(client.id)) {
                io.to(client.id).emit("recv-msg", "Slow down before guessing again", "⚠️");
                return;
            }
            const currWord = await redisClient.json_get(name, '.gameState.currentWord');
            const userWhoGuessed = await redisClient.json_get(name, '.gameState.userWhoGuessed');
            if (currWord.toLowerCase() === guess.toLowerCase()) {
                if (userWhoGuessed.includes(client.id)) {
                    console.log("already guessed");
                    return;
                }
                const joy = ["🥳", "🎊", "🔥", "🎉", "💥", "🎇", "🎆", "🎯"];
                const randomIndex = Math.floor(Math.random() * joy.length);
                const randomJoy = joy[randomIndex];

                io.to(client.id).emit("rightWord", currWord);
                io.to(name).emit("recv-msg", `${randomJoy} ${username} guessed the word correctly`, "📢");
                await appendChatHistory(name, "📢", `${randomJoy} ${username} guessed the word correctly`, "system");

                let roomJson = await redisClient.json_get(name, '.');
                // update score
                roomJson.users = roomJson.users.map(user => {
                    if (user.socketId === client.id) {
                        user.score = parseInt(user.score) + timer;
                    }
                    return user;
                });
                await redisClient.json_set(name, '.users', roomJson.users);
                await redisClient.json_arrappend(name, '.gameState.userWhoGuessed', client.id);
                io.to(name).emit("guessProgress", {
                    username,
                    guessedCount: userWhoGuessed.length,
                    totalGuessers: Math.max(roomJson.users.length - 1, 1)
                });
                console.log("right");
            }
            else {
                const distance = levenshtein_distance(currWord.toLowerCase(), guess.toLowerCase());
                if (userWhoGuessed.includes(client.id) && distance <= 1) {
                    console.log("already guessed");
                    return;
                }
                if (distance <= 1) {
                    io.to(name).emit("recv-msg", `${username} is so close to the word`, "📢");
                    await appendChatHistory(name, "📢", `${username} is so close to the word`, "system");
                    return;
                }
                await appendChatHistory(name, username, guess);
                io.to(name).emit("recv-msg", guess, username);
            }
        } catch (e) {
            console.log(e);
        }
    })

//     kickVote
    client.on("kickVote", async (name, player, username) => {
        try {
            let roomJson = await redisClient.json_get(name, '.');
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
                io.to(name).emit("getPlayerList", roomJson.users);
                await redisClient.json_set(name, '.', roomJson);

                if (roomJson.gameState.turn === player.socketId && roomJson.gameState.currentWord === "") {
                    const newTurn = {
                        turn: newUsers[Math.min(idxOfUser, newUsers.length - 1)]?.socketId,
                        username: newUsers[Math.min(idxOfUser, newUsers.length - 1)]?.username,
                        currentWord: "",
                        userWhoGuessed: roomJson.gameState.userWhoGuessed
                    };
                    await redisClient.json_set(name, '.gameState', newTurn);
                    io.to(name).emit("getHostName", newTurn);
                }

                io.to(name).emit("recv-msg", `${username} voted to kick ${player.username} (${user.kickVote.length} / ${Math.floor(((roomJson.users.length + 1) / 3) * 2)})`, "📢");
                io.sockets.sockets.get(player.socketId).leave(name);
                io.to(name).emit("leave", `🏌️ ${player.username} has been Kicked Out`);
                await appendChatHistory(name, "🏌️", `${player.username} has been kicked out`, "leave");
                roomJson.users = roomJson.users.filter(user => user.socketId !== player.socketId);
                await redisClient.json_set(name, '.users', roomJson.users);
                await redisClient.json_numincrby(name, '.count', -1);
                console.log("Kicked " + player.username);
                await redisClient.json_arrappend(name, '.kickedOutUsers', player.socketId);
                return;
            }
            io.to(name).emit("recv-msg", `${username} voted to kick ${player.username} (${user.kickVote.length} / ${Math.floor((roomJson.users.length / 3) * 2)})`, "📢")
            await appendChatHistory(name, "📢", `${username} voted to kick ${player.username}`, "system");
            await redisClient.json_set(name, '.users', roomJson.users);
            console.log("kick vote");
        } catch (e) {
            console.log(e);

        }
    })

//     isPrivate
    client.on("isPrivate", async (name, res) => {
        try {
            const roomPassword = await redisClient.json_get(name, '.password');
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
