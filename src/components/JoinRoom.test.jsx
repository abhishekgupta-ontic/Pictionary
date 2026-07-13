import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JoinRoom from './JoinRoom.jsx';
import { useConnectionState } from '../ConnectionStateContext.jsx';
import { socket } from '../socket.js';
import { toast } from 'react-toastify';

vi.mock('../socket.js', () => ({
    socket: {
        emit: vi.fn(),
    },
}));

vi.mock('../ConnectionStateContext.jsx', () => ({
    useConnectionState: vi.fn(),
}));

vi.mock('react-toastify', () => ({
    toast: { error: vi.fn(), success: vi.fn() },
    ToastContainer: () => null,
}));

vi.mock('sweetalert2', () => ({
    default: { fire: vi.fn() },
}));

const baseState = {
    roomName: '',
    setRoomName: vi.fn(),
    playerName: 'player1',
    setPlayerName: vi.fn(),
    isConnected: true,
    connectionStatus: 'connected',
};

const renderJoinRoom = () =>
    render(
        <MemoryRouter>
            <JoinRoom />
        </MemoryRouter>
    );

describe('JoinRoom', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useConnectionState.mockReturnValue({ ...baseState });
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    describe('Join button disabled state', () => {
        it('is enabled when connected and connectionStatus is "connected"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            renderJoinRoom();
            expect(screen.getByRole('button', { name: 'Join' })).toBeEnabled();
        });

        it('is disabled when not connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderJoinRoom();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "connecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connecting' });
            renderJoinRoom();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "reconnecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'reconnecting' });
            renderJoinRoom();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });
    });

    describe('handleJoin connection guard', () => {
        it('does not emit any socket events when clicking the disabled Join button while disconnected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderJoinRoom();

            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            expect(socket.emit).not.toHaveBeenCalled();
        });

        it('proceeds with room-name validation once connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            renderJoinRoom();

            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            expect(toast.error).toHaveBeenCalledWith(
                'Room name cannot be empty',
                expect.any(Object)
            );
            expect(socket.emit).not.toHaveBeenCalled();
        });

        it('emits "isPrivate" then "joinRoom" when connected with a valid room name and player name', async () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            socket.emit.mockImplementation((event, ...args) => {
                const callback = args[args.length - 1];
                if (event === 'isPrivate') callback(false);
                if (event === 'joinRoom') callback({ code: 200 });
            });

            renderJoinRoom();
            fireEvent.change(screen.getByPlaceholderText('Enter Room Name'), {
                target: { value: 'MyRoom' },
            });
            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            await waitFor(() => {
                expect(socket.emit).toHaveBeenCalledWith('isPrivate', 'MyRoom', expect.any(Function));
            });
            expect(socket.emit).toHaveBeenCalledWith('joinRoom', 'MyRoom', 'player1', '', expect.any(Function));
            expect(toast.success).toHaveBeenCalledWith(`Joined Room "MyRoom"`, expect.any(Object));
        });
    });
});