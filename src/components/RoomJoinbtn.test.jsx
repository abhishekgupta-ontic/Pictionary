import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RoomJoinbtn from './RoomJoinbtn.jsx';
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
}));

vi.mock('sweetalert2', () => ({
    default: { fire: vi.fn() },
}));

const baseState = {
    playerName: 'player1',
    roomName: '',
    setRoomName: vi.fn(),
    isConnected: true,
    connectionStatus: 'connected',
};

const renderButton = (props = {}) =>
    render(
        <MemoryRouter>
            <RoomJoinbtn room="LobbyRoom" isPrivate={false} {...props} />
        </MemoryRouter>
    );

describe('RoomJoinbtn', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useConnectionState.mockReturnValue({ ...baseState });
    });

    describe('disabled state', () => {
        it('is enabled when connected and connectionStatus is "connected"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            renderButton();
            expect(screen.getByRole('button', { name: 'Join' })).toBeEnabled();
        });

        it('is disabled when not connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderButton();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "connecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connecting' });
            renderButton();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "reconnecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'reconnecting' });
            renderButton();
            expect(screen.getByRole('button', { name: 'Join' })).toBeDisabled();
        });
    });

    describe('handleJoinRoom connection guard', () => {
        it('does not emit "joinRoom" when clicking the disabled button while disconnected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderButton();

            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            expect(socket.emit).not.toHaveBeenCalled();
        });

        it('emits "joinRoom" with an empty password for a public room when connected', async () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            socket.emit.mockImplementation((event, room, playerName, password, callback) => {
                callback({ code: 200 });
            });

            renderButton({ room: 'LobbyRoom', isPrivate: false });
            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            await waitFor(() => {
                expect(socket.emit).toHaveBeenCalledWith(
                    'joinRoom',
                    'LobbyRoom',
                    'player1',
                    '',
                    expect.any(Function)
                );
            });
            expect(toast.success).toHaveBeenCalledWith(`Joined Room "LobbyRoom"`, expect.any(Object));
        });

        it('shows an error toast when the server responds with a non-200 code', async () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            socket.emit.mockImplementation((event, room, playerName, password, callback) => {
                callback({ code: 400, message: 'Room is full' });
            });

            renderButton({ room: 'LobbyRoom', isPrivate: false });
            fireEvent.click(screen.getByRole('button', { name: 'Join' }));

            await waitFor(() => {
                expect(toast.error).toHaveBeenCalledWith('Room is full', expect.any(Object));
            });
        });
    });
});