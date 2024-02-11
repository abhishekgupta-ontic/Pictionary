import React, {useState, useEffect, useRef} from 'react';
import {socket} from "../../socket.js";
import {useConnectionState} from "../../ConnectionStateContext.jsx";
import LeaveRoom from "../LeaveRoom.jsx";
import StartGame from "../StartGame.jsx";

// i can also use normal point with color sharing but previous point will be not shown for new User
const DrawingBoard = () => {
    const [color, setColor] = useState('#000000');
    const [size, setSize] = useState(2);
    const [isDrawing, setIsDrawing] = useState(false);
    const canvasRef = useRef(null);
    const {roomName} = useConnectionState();
    const {playerName} = useConnectionState();
    const {rounds, setRounds} = useConnectionState();
    const {hostName} = useConnectionState();

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        const handleCanvasData = (data, username) => {
            const image = new Image();
            image.onload = function () {
                ctx.drawImage(image, 0, 0);
            };
            image.src = data;
        };

        function clearCanvas() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        socket.on('clearCanvas', () => {
            clearCanvas();
        });

        socket.on("roundDetails", (currRound, totalRounds) => {
            setRounds({totalRounds: totalRounds, currRound: currRound});
            console.log(rounds);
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
        }
    }, [color, size]);

    const drawOnCanvas = (e) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const {offsetX, offsetY} = e.nativeEvent;

        ctx.beginPath();
        ctx.moveTo(lastMousePos.x, lastMousePos.y);
        ctx.lineTo(offsetX, offsetY);
        ctx.closePath();
        ctx.stroke();

        setLastMousePos({x: offsetX, y: offsetY});

        const base64ImageData = canvas.toDataURL("image/webp", 0.00001);
        socket.emit("draw", base64ImageData, playerName, roomName);
    };

    const handleMouseDown = (e) => {
        setIsDrawing(true);
        setLastMousePos({x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY});
    };

    const handleMouseUp = () => {
        setIsDrawing(false);
    };

    const [lastMousePos, setLastMousePos] = useState({x: 0, y: 0});

    const changeColor = (e) => {
        setColor(e.target.value);
    };

    const changeSize = (e) => {
        setSize(e.target.value);
    };

    const predefinedColors = [
        {name: 'Black', value: '#000000'},
        {name: 'Red', value: '#ff0000'},
        {name: 'Green', value: '#00ff00'},
        {name: 'Blue', value: '#0000ff'},
        {name: 'Yellow', value: '#ffff00'},
    ];

    return (
        <div className="flex items-start flex-col w-3/4 mr-0.2">
            <div className="flex items-start flex-col w-full">
                <canvas
                    width="1140"
                    height="600"
                    className="border-4 border-slate-600 border-b-double"
                    ref={canvasRef}
                    onMouseDown={hostName.turn === socket.id ? handleMouseDown : null}
                    onMouseUp={hostName.turn === socket.id ? handleMouseUp : null}
                    onMouseMove={hostName.turn === socket.id ? drawOnCanvas : null}
                ></canvas>
            </div>

            <div className="flex items-center mt-4 space-x-4">
                <p className="text-black font-semibold ml-2">Round: {rounds.currRound}/{rounds.totalRounds}</p>
                <div className={`flex items-center space-x-4 ${hostName.turn === socket.id ? 'visible' : 'invisible'}`}>
                    <label className="text-black font-semibold" htmlFor="icolor">🖌 Color:</label>
                    <input
                        type="color"
                        id="icolor"
                        value={color}
                        onChange={changeColor}
                        className="p-2 border border-gray-300 rounded focus:outline-none focus:ring focus:border-blue-500 hover:border-blue-400"
                        style={{backgroundColor: color}}
                    />

                    <label className="text-black font-semibold">📏 Select Size:</label>
                    <input
                        type="number"
                        value={size}
                        min="1"
                        onChange={changeSize}
                        placeholder={2}
                        className="p-2 border w-20 border-gray-300 rounded focus:outline-none focus:ring focus:border-blue-500"
                    />

                    <button
                        onClick={() => {
                            socket.emit('clearCanvas', roomName, playerName);
                        }}
                        className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 focus:outline-none"
                    >
                        Clear Canvas
                    </button>
                </div>

                <LeaveRoom/>

                <StartGame/>
            </div>
        </div>
    );
};

export default DrawingBoard;
