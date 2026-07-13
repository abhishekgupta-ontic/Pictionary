import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AvailableGames from './AvailableGames.jsx';
import { useConnectionState } from '../ConnectionStateContext.jsx';
import { socket } from '../socket.js';

vi.mock('../socket.js', () => ({
    socket: {
        on: vi.fn(),
        off: vi.fn(),
        emit: vi.fn(),
    },
}));

vi.mock('../ConnectionStateContext.jsx', () => ({
    useConnectionState: vi.fn(),
}));

const baseState = {
    isConnected: true,
    connectionStatus: 'connected',
    lastSocketError: '',
    rooms: [],
    setRooms: vi.fn(),
    isCreated: false,
};

describe('AvailableGames', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useConnectionState.mockReturnValue({ ...baseState });
    });

    describe('refresh button disabled state', () => {
        it('is enabled when connected and connectionStatus is "connected"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            render(<AvailableGames />);
            expect(screen.getByRole('button', { name: '🔄' })).toBeEnabled();
        });

        it('is disabled when not connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            render(<AvailableGames />);
            expect(screen.getByRole('button', { name: '🔄' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "connecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connecting' });
            render(<AvailableGames />);
            expect(screen.getByRole('button', { name: '🔄' })).toBeDisabled();
        });

        it('is disabled when connectionStatus is "reconnecting"', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'reconnecting' });
            render(<AvailableGames />);
            expect(screen.getByRole('button', { name: '🔄' })).toBeDisabled();
        });
    });

    describe('refreshRoomList behavior', () => {
        it('emits "getRooms" when clicked while connected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'connected' });
            render(<AvailableGames />);
            socket.emit.mockClear();

            fireEvent.click(screen.getByRole('button', { name: '🔄' }));

            expect(socket.emit).toHaveBeenCalledWith('getRooms', expect.any(Function));
        });

        it('does not emit "getRooms" when clicking the disabled button while disconnected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            render(<AvailableGames />);
            socket.emit.mockClear();

            fireEvent.click(screen.getByRole('button', { name: '🔄' }));

            expect(socket.emit).not.toHaveBeenCalledWith('getRooms', expect.any(Function));
        });
    });

    describe('lastSocketError banner', () => {
        it('renders a stale-room warning when lastSocketError is set', () => {
            useConnectionState.mockReturnValue({ ...baseState, lastSocketError: 'transport close' });
            render(<AvailableGames />);
            expect(screen.getByText(/Room list may be stale: transport close/)).toBeInTheDocument();
        });

        it('does not render the warning when lastSocketError is empty', () => {
            useConnectionState.mockReturnValue({ ...baseState, lastSocketError: '' });
            render(<AvailableGames />);
            expect(screen.queryByText(/Room list may be stale/)).not.toBeInTheDocument();
        });
    });
});