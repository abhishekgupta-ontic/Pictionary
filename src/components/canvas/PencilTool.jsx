import React, { useEffect, useRef } from 'react';
import { socket } from "../../socket.js";
import { useConnectionState } from "../../ConnectionStateContext.jsx";

function App() {
    const canvasRef = useRef(null);
    const isDrawing = useRef(false);
    const { roomName } = useConnectionState();
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        let drawing = false;

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mousemove', draw);

        function startDrawing(e) {
            drawing = true;
            draw(e);
        }

        function stopDrawing() {
            drawing = false;
            ctx.beginPath();
        }

        function draw(e) {
            if (!drawing) return;

            const { offsetX, offsetY } = e;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'black';

            ctx.lineTo(offsetX, offsetY);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(offsetX, offsetY);

            // Emit the drawing data to other clients
            socket.emit('draw', { x: offsetX, y: offsetY });
        }

        socket.on('draw', (data) => {
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = 'red';

            ctx.lineTo(data.x, data.y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(data.x, data.y);
        });

        function clearCanvas() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        socket.on('clearCanvas', () => {
            clearCanvas();
        });

        return () => {
            canvas.removeEventListener('mousedown', startDrawing);
            canvas.removeEventListener('mouseup', stopDrawing);
            canvas.removeEventListener('mousemove', draw);
        };
    }, []);


    return (
        <div>
            <canvas
                ref={canvasRef}
                width="800"
                height="600"
                style={{ border: '1px solid #ccc' }}
            />
            <button onClick={() => { socket.emit('clearCanvas', roomName); }}>Clear</button>
        </div>
    );
}

export default App;
