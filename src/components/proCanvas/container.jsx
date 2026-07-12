import React, {useState, useEffect, useRef} from 'react';
import {socket} from "../../socket.js";
import {useConnectionState} from "../../ConnectionStateContext.jsx";
import LeaveRoom from "../LeaveRoom.jsx";
import StartGame from "../StartGame.jsx";

const brushPresets = [
    {label: "Fine", size: 2},
    {label: "Marker", size: 8},
    {label: "Bold", size: 16},
    {label: "Fill", size: 28},
];

const predefinedColors = [
    {name: 'Black', value: '#000000'},
    {name: 'Red', value: '#ff0000'},
    {name: 'Green', value: '#00ff00'},
    {name: 'Blue', value: '#0000ff'},
    {name: 'Yellow', value: '#ffff00'},
    {name: 'Purple', value: '#7c3aed'},
];

// i can also use normal point with color sharing but previous point will be not shown for new User
const DrawingBoard = () => {
    const [color, setColor] = useState('#000000');
    const [size, setSize] = useState(2);
    const [tool, setTool] = useState('brush');
    const [isDrawing, setIsDrawing] = useState(false);
    const [lastMousePos, setLastMousePos] = useState({x: 0, y: 0});
    const [colorHistory, setColorHistory] = useState(['#000000']);
    const [lastSyncAt, setLastSyncAt] = useState("");
    const canvasRef = useRef(null);
    const pendingSnapshotRef = useRef(null);
    const syncTimeoutRef = useRef(null);
    const lastSyncRef = useRef(0);
    const {roomName} = useConnectionState();
    const {playerName} = useConnectionState();
    const {rounds, setRounds} = useConnectionState();
    const {hostName} = useConnectionState();
    const isHost = hostName.turn === socket.id;

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const handleCanvasData = (data) => {
            const image = new Image();
            image.onload = function () {
                ctx.drawImage(image, 0, 0);
            };
            image.src = typeof data === "string" ? data : data.image;
        };

        function clearCanvas() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        socket.on('clearCanvas', () => {
            clearCanvas();
        });

        socket.on("roundDetails", (currRound, totalRounds) => {
            setRounds({totalRounds: totalRounds, currRound: currRound});
        });

        socket.on("draw", handleCanvasData);

        return () => {
            socket.off("draw", handleCanvasData);
            socket.off("clearCanvas");
        };
    }, []);

    useEffect(() => {
        if (canvasRef.current) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');

            ctx.strokeStyle = color;
            ctx.lineWidth = size;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
        }
    }, [color, size, tool]);

    const getCanvasPoint = (event) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const source = event.touches?.[0] || event.changedTouches?.[0] || event.nativeEvent;

        if (source.clientX !== undefined) {
            return {
                x: source.clientX - rect.left,
                y: source.clientY - rect.top,
            };
        }

        return {
            x: source.offsetX,
            y: source.offsetY,
        };
    };

    const syncCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas || !roomName) {
            return;
        }

        pendingSnapshotRef.current = canvas.toDataURL("image/webp", 0.2);
        const elapsed = Date.now() - lastSyncRef.current;

        if (elapsed > 250) {
            socket.emit("draw", pendingSnapshotRef.current, playerName, roomName);
            lastSyncRef.current = Date.now();
            setLastSyncAt(new Date().toLocaleTimeString());
            return;
        }

        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = setTimeout(() => {
            socket.emit("draw", pendingSnapshotRef.current, playerName, roomName);
            lastSyncRef.current = Date.now();
            setLastSyncAt(new Date().toLocaleTimeString());
        }, 250 - elapsed);
    };

    const drawOnCanvas = (e) => {
        if (!isDrawing || !isHost) return;
        e.preventDefault();

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const {x, y} = getCanvasPoint(e);

        ctx.beginPath();
        ctx.moveTo(lastMousePos.x, lastMousePos.y);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.stroke();

        setLastMousePos({x, y});
        syncCanvas();
    };

    const startDrawing = (e) => {
        if (!isHost) {
            return;
        }
        e.preventDefault();
        setIsDrawing(true);
        setLastMousePos(getCanvasPoint(e));
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        syncCanvas();
    };

    const changeColor = (e) => {
        const nextColor = e.target.value;
        setTool('brush');
        setColor(nextColor);
        setColorHistory((history) => [nextColor, ...history.filter((item) => item !== nextColor)].slice(0, 5));
    };

    const changeSize = (e) => {
        setSize(e.target.value);
    };

    const selectPreset = (preset) => {
        setTool('brush');
        setSize(preset.size);
    };

    const clearCanvasForRoom = () => {
        if (!window.confirm("Clear the canvas for everyone?")) {
            return;
        }
        socket.emit('clearCanvas', roomName, playerName);
    };

    return (
        <div className="flex items-start flex-col w-3/4 mr-0.2">
            <div className="flex items-start flex-col w-full">
                <canvas
                    width="1140"
                    height="600"
                    className={`border-4 border-slate-600 border-b-double ${isHost ? 'cursor-crosshair' : 'cursor-not-allowed opacity-90'}`}
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onMouseMove={drawOnCanvas}
                    onTouchStart={startDrawing}
                    onTouchMove={drawOnCanvas}
                    onTouchEnd={stopDrawing}
                ></canvas>
            </div>

            <div className="flex items-center mt-4 space-x-4 flex-wrap gap-y-3">
                <p className="text-black font-semibold ml-2">Round: {rounds.currRound}/{rounds.totalRounds}</p>
                <div className={`flex items-center space-x-3 flex-wrap gap-y-2 ${isHost ? 'visible' : 'opacity-40 pointer-events-none'}`}>
                    <label className="text-black font-semibold" htmlFor="icolor">🖌 Color:</label>
                    <input
                        type="color"
                        id="icolor"
                        value={color}
                        onChange={changeColor}
                        className="p-2 border border-gray-300 rounded focus:outline-none focus:ring focus:border-blue-500 hover:border-blue-400"
                        style={{backgroundColor: color}}
                    />

                    <div className="flex items-center space-x-1">
                        {predefinedColors.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                title={item.name}
                                onClick={() => changeColor({target: {value: item.value}})}
                                className="h-7 w-7 rounded-full border-2 border-white shadow"
                                style={{backgroundColor: item.value}}
                            />
                        ))}
                    </div>

                    <div className="flex items-center space-x-1">
                        {colorHistory.map((item) => (
                            <button
                                key={item}
                                type="button"
                                title={`Recent ${item}`}
                                onClick={() => changeColor({target: {value: item}})}
                                className="h-6 w-6 rounded border border-gray-500"
                                style={{backgroundColor: item}}
                            />
                        ))}
                    </div>

                    <label className="text-black font-semibold">📏 Size:</label>
                    <input
                        type="range"
                        value={size}
                        min="1"
                        max="40"
                        onChange={changeSize}
                        className="w-28"
                    />
                    <input
                        type="number"
                        value={size}
                        min="1"
                        max="40"
                        onChange={changeSize}
                        placeholder={2}
                        className="p-2 border w-20 border-gray-300 rounded focus:outline-none focus:ring focus:border-blue-500"
                    />

                    {brushPresets.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => selectPreset(preset)}
                            className={`px-3 py-2 rounded-md text-white ${Number(size) === preset.size && tool === 'brush' ? 'bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'}`}
                        >
                            {preset.label}
                        </button>
                    ))}

                    <button
                        type="button"
                        onClick={() => setTool(tool === 'eraser' ? 'brush' : 'eraser')}
                        className={`text-white px-4 py-2 rounded-md focus:outline-none ${tool === 'eraser' ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-800'}`}
                    >
                        Eraser
                    </button>

                    <button
                        onClick={clearCanvasForRoom}
                        className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 focus:outline-none"
                    >
                        Clear Canvas
                    </button>
                </div>

                <p className="text-xs text-gray-700 font-mono">
                    {lastSyncAt ? `Last sync ${lastSyncAt}` : "Waiting for first stroke"}
                </p>

                <LeaveRoom/>

                <StartGame/>
            </div>
        </div>
    );
};

export default DrawingBoard;
