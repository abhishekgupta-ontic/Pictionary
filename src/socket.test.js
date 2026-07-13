import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockIo = vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    io: { on: vi.fn(), off: vi.fn() },
}));

vi.mock('socket.io-client', () => ({
    io: (...args) => mockIo(...args),
}));

describe('socket.js', () => {
    beforeEach(() => {
        vi.resetModules();
        mockIo.mockClear();
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('uses VITE_SOCKET_URL as the socket URL when it is defined', async () => {
        vi.stubEnv('VITE_SOCKET_URL', 'https://custom-server.example.com');

        const { SOCKET_URL } = await import('./socket.js');

        expect(SOCKET_URL).toBe('https://custom-server.example.com');
        expect(mockIo).toHaveBeenCalledWith(
            'https://custom-server.example.com',
            expect.objectContaining({ autoConnect: false })
        );
    });

    it('falls back to window.location.origin when VITE_SOCKET_URL is not set', async () => {
        vi.stubEnv('VITE_SOCKET_URL', '');

        const { SOCKET_URL } = await import('./socket.js');

        expect(SOCKET_URL).toBe(window.location.origin);
        expect(mockIo).toHaveBeenCalledWith(
            window.location.origin,
            expect.objectContaining({ autoConnect: false })
        );
    });

    it('configures the socket with autoConnect disabled', async () => {
        vi.stubEnv('VITE_SOCKET_URL', 'https://custom-server.example.com');

        await import('./socket.js');

        expect(mockIo).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({ autoConnect: false })
        );
    });

    it('configures reconnection with 5 attempts and a 1000ms delay', async () => {
        vi.stubEnv('VITE_SOCKET_URL', 'https://custom-server.example.com');

        await import('./socket.js');

        expect(mockIo).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
            })
        );
    });

    it('configures a connection timeout of 6000ms', async () => {
        vi.stubEnv('VITE_SOCKET_URL', 'https://custom-server.example.com');

        await import('./socket.js');

        expect(mockIo).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({ timeout: 6000 })
        );
    });

    it('exports a socket instance produced by io()', async () => {
        vi.stubEnv('VITE_SOCKET_URL', 'https://custom-server.example.com');

        const { socket } = await import('./socket.js');

        expect(mockIo).toHaveBeenCalledTimes(1);
        expect(socket).toBeDefined();
        expect(typeof socket.on).toBe('function');
        expect(typeof socket.connect).toBe('function');
    });
});