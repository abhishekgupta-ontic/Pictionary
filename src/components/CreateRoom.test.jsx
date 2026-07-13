import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CreateRoom from './CreateRoom.jsx';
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
    isCreated: false,
    setIsCreated: vi.fn(),
    isConnected: true,
    connectionStatus: 'connected',
    playerName: 'player1',
    setPlayerName: vi.fn(),
};

const renderCreateRoom = () =>
    render(
        <MemoryRouter>
            <CreateRoom />
        </MemoryRouter>
    );

describe('CreateRoom', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useConnectionState.mockReturnValue({ ...baseState });
    });

    describe('Create button disabled state', () => {
        it('is enabled when connected and connectionStatus is "connected"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            renderCreateRoom();
            expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
        });

        it('is disabled when not connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderCreateRoom();
            expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "connecting" even if isConnected is true', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connecting' });
            renderCreateRoom();
            expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "reconnecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'reconnecting' });
            renderCreateRoom();
            expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
        });
    });

    describe('handleCreate connection guard', () => {
        it('does not emit "createGame" when clicking the disabled Create button while disconnected', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                roomName: 'MyRoom',
                isConnected: false,
                connectionStatus: 'disconnected',
            });
            renderCreateRoom();

            fireEvent.click(screen.getByRole('button', { name: 'Create' }));

            expect(socket.emit).not.toHaveBeenCalled();
        });

        it('proceeds with room-name validation once connected', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                roomName: '',
                isConnected: true,
                connectionStatus: 'connected',
            });
            renderCreateRoom();

            fireEvent.click(screen.getByRole('button', { name: 'Create' }));

            expect(toast.error).toHaveBeenCalledWith(
                'Room name cannot be empty',
                expect.any(Object)
            );
        });

        it('emits "createGame" when connected and a room name is provided', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                roomName: 'MyRoom',
                isConnected: true,
                connectionStatus: 'connected',
            });
            renderCreateRoom();

            fireEvent.click(screen.getByRole('button', { name: 'Create' }));

            expect(socket.emit).toHaveBeenCalledWith(
                'createGame',
                'MyRoom',
                'player1',
                3,
                60,
                '',
                expect.any(Function)
            );
        });
    });
});