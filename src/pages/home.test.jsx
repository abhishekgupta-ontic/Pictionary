import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import Home from './home.jsx';
import { useConnectionState } from '../ConnectionStateContext.jsx';

vi.mock('../socket.js', () => ({
    socket: { on: vi.fn() },
}));

vi.mock('../ConnectionStateContext.jsx', () => ({
    useConnectionState: vi.fn(),
}));

vi.mock('../components/AvailableGames.jsx', () => ({
    default: () => <div data-testid="available-games" />,
}));
vi.mock('../components/CreateRoom.jsx', () => ({
    default: () => <div data-testid="create-room" />,
}));
vi.mock('../components/JoinRoom.jsx', () => ({
    default: () => <div data-testid="join-room" />,
}));

const baseState = {
    isConnected: false,
    playerName: '',
    connectionStatus: 'disconnected',
    lastSocketError: '',
    setIsStarted: vi.fn(),
    setTimer: vi.fn(),
    setRounds: vi.fn(),
};

describe('Home', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useConnectionState.mockReturnValue({ ...baseState });
    });

    describe('when connected', () => {
        it('renders the welcome message with the player name and the game components', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, playerName: 'Alice' });
            render(<Home />);

            expect(screen.getByText(/Welcome to Pictionary! - Alice/)).toBeInTheDocument();
            expect(screen.getByTestId('available-games')).toBeInTheDocument();
            expect(screen.getByTestId('create-room')).toBeInTheDocument();
            expect(screen.getByTestId('join-room')).toBeInTheDocument();
        });
    });

    describe('when disconnected', () => {
        it('shows the default "connect to play" prompt for the default connectionStatus', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            render(<Home />);

            expect(screen.getByText(/Please connect to the server to play/)).toBeInTheDocument();
        });

        it('shows a "Connecting to the server..." message while connecting', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'connecting' });
            render(<Home />);

            expect(screen.getByText(/Connecting to the server\.\.\./)).toBeInTheDocument();
            expect(screen.queryByText(/Please connect to the server to play/)).not.toBeInTheDocument();
        });

        it('shows a "Connecting to the server..." message while reconnecting', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'reconnecting' });
            render(<Home />);

            expect(screen.getByText(/Connecting to the server\.\.\./)).toBeInTheDocument();
        });

        it('shows the last connection error when present', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                isConnected: false,
                connectionStatus: 'error',
                lastSocketError: 'timeout',
            });
            render(<Home />);

            expect(screen.getByText(/Last connection error: timeout/)).toBeInTheDocument();
        });

        it('does not show a connection-error message when there is none', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, lastSocketError: '' });
            render(<Home />);

            expect(screen.queryByText(/Last connection error:/)).not.toBeInTheDocument();
        });
    });
});