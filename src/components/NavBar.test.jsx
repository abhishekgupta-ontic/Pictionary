import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NavBar from './NavBar.jsx';
import { useConnectionState } from '../ConnectionStateContext.jsx';
import { socket, SOCKET_URL } from '../socket.js';
import { toast } from 'react-toastify';

vi.mock('../socket.js', () => ({
    socket: {
        on: vi.fn(),
        off: vi.fn(),
        emit: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        auth: {},
        io: {
            on: vi.fn(),
            off: vi.fn(),
        },
    },
    SOCKET_URL: 'https://test-server.example.com',
}));

vi.mock('../ConnectionStateContext.jsx', () => ({
    useConnectionState: vi.fn(),
}));

vi.mock('react-toastify', () => ({
    toast: { error: vi.fn(), success: vi.fn() },
    ToastContainer: () => null,
}));

const baseState = {
    isConnected: false,
    setIsConnected: vi.fn(),
    connectionStatus: 'disconnected',
    setConnectionStatus: vi.fn(),
    lastSocketError: '',
    setLastSocketError: vi.fn(),
    lastConnectedAt: '',
    setLastConnectedAt: vi.fn(),
    playerName: '',
    setPlayerName: vi.fn(),
};

const renderNavBar = () =>
    render(
        <MemoryRouter>
            <NavBar />
        </MemoryRouter>
    );

const getSocketHandler = (eventName) => {
    const call = socket.on.mock.calls.find(([event]) => event === eventName);
    return call ? call[1] : undefined;
};

const getIoHandler = (eventName) => {
    const call = socket.io.on.mock.calls.find(([event]) => event === eventName);
    return call ? call[1] : undefined;
};

describe('NavBar', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        socket.auth = {};
        useConnectionState.mockReturnValue({ ...baseState });
    });

    describe('rendering based on connection state', () => {
        it('shows the player name input and "Connect" label when disconnected', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'disconnected' });
            renderNavBar();

            expect(screen.getByPlaceholderText('Player Name')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Connect' })).toBeEnabled();
        });

        it('shows the username and status line when connected', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                isConnected: true,
                connectionStatus: 'connected',
                playerName: 'Alice',
                lastConnectedAt: '10:00:00',
            });
            renderNavBar();

            expect(screen.getByText('Username: Alice')).toBeInTheDocument();
            expect(screen.getByText('connected at 10:00:00')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Connected' })).toBeInTheDocument();
        });

        it('omits the "at <time>" suffix when lastConnectedAt is empty', () => {
            useConnectionState.mockReturnValue({
                ...baseState,
                isConnected: true,
                connectionStatus: 'connected',
                playerName: 'Alice',
                lastConnectedAt: '',
            });
            renderNavBar();

            const statusText = screen.getByText('connected', { exact: false, selector: 'p' });
            expect(statusText.textContent.trim()).toBe('connected');
        });

        it('shows "Connecting..." and disables the button while connecting', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, connectionStatus: 'connecting' });
            renderNavBar();

            const button = screen.getByRole('button', { name: 'Connecting...' });
            expect(button).toBeDisabled();
        });

        it('shows "Connecting..." and disables the button while reconnecting', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: true, connectionStatus: 'reconnecting' });
            renderNavBar();

            const button = screen.getByRole('button', { name: 'Connecting...' });
            expect(button).toBeDisabled();
        });

        it('renders the SOCKET_URL in the status footer', () => {
            renderNavBar();
            expect(screen.getByText(`Server: ${SOCKET_URL}`)).toBeInTheDocument();
        });

        it('shows the last socket error in the footer when present', () => {
            useConnectionState.mockReturnValue({ ...baseState, lastSocketError: 'transport close' });
            renderNavBar();
            expect(screen.getByText('Last error: transport close')).toBeInTheDocument();
        });

        it('does not show a "Last error" entry when there is no error', () => {
            useConnectionState.mockReturnValue({ ...baseState, lastSocketError: '' });
            renderNavBar();
            expect(screen.queryByText(/Last error:/)).not.toBeInTheDocument();
        });
    });

    describe('handleConnect', () => {
        it('shows an error toast and does not connect when the player name is empty', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, playerName: '' });
            renderNavBar();

            fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

            expect(toast.error).toHaveBeenCalledWith('Please Enter Player name', expect.any(Object));
            expect(socket.connect).not.toHaveBeenCalled();
        });

        it('shows an error toast when the player name is only whitespace', () => {
            useConnectionState.mockReturnValue({ ...baseState, isConnected: false, playerName: '   ' });
            renderNavBar();

            fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

            expect(toast.error).toHaveBeenCalledWith('Please Enter Player name', expect.any(Object));
            expect(socket.connect).not.toHaveBeenCalled();
        });

        it('trims the player name, sets auth, and connects when disconnected', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            const setLastSocketError = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                isConnected: false,
                playerName: '  Alice  ',
                setIsConnected,
                setConnectionStatus,
                setLastSocketError,
            });
            renderNavBar();

            fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

            expect(socket.auth).toEqual({ playerName: 'Alice' });
            expect(socket.connect).toHaveBeenCalledTimes(1);
            expect(setConnectionStatus).toHaveBeenCalledWith('connecting');
            expect(setLastSocketError).toHaveBeenCalledWith('');
            expect(setIsConnected).toHaveBeenCalledWith(true);
        });

        it('disconnects the socket when clicking while already connected', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                isConnected: true,
                connectionStatus: 'connected',
                playerName: 'Alice',
                setIsConnected,
                setConnectionStatus,
            });
            renderNavBar();

            fireEvent.click(screen.getByRole('button', { name: 'Connected' }));

            expect(socket.disconnect).toHaveBeenCalledTimes(1);
            expect(setIsConnected).toHaveBeenCalledWith(false);
            expect(setConnectionStatus).toHaveBeenCalledWith('disconnected');
        });
    });

    describe('socket event handlers registered in useEffect', () => {
        it('registers listeners for notUnique, connect, disconnect and connect_error', () => {
            renderNavBar();

            expect(socket.on).toHaveBeenCalledWith('notUnique', expect.any(Function));
            expect(socket.on).toHaveBeenCalledWith('connect', expect.any(Function));
            expect(socket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
            expect(socket.on).toHaveBeenCalledWith('connect_error', expect.any(Function));
            expect(socket.io.on).toHaveBeenCalledWith('reconnect_attempt', expect.any(Function));
        });

        it('handles "connect" by marking as connected and clearing the error', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            const setLastSocketError = vi.fn();
            const setLastConnectedAt = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                setIsConnected,
                setConnectionStatus,
                setLastSocketError,
                setLastConnectedAt,
            });
            renderNavBar();

            getSocketHandler('connect')();

            expect(setIsConnected).toHaveBeenCalledWith(true);
            expect(setConnectionStatus).toHaveBeenCalledWith('connected');
            expect(setLastSocketError).toHaveBeenCalledWith('');
            expect(setLastConnectedAt).toHaveBeenCalledWith(expect.any(String));
        });

        it('handles "disconnect" with "io server disconnect" reason as a final disconnect', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            const setLastSocketError = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                setIsConnected,
                setConnectionStatus,
                setLastSocketError,
            });
            renderNavBar();

            getSocketHandler('disconnect')('io server disconnect');

            expect(setIsConnected).toHaveBeenCalledWith(false);
            expect(setConnectionStatus).toHaveBeenCalledWith('disconnected');
            expect(setLastSocketError).toHaveBeenCalledWith('io server disconnect');
        });

        it('handles "disconnect" with other reasons as a reconnecting state', () => {
            const setConnectionStatus = vi.fn();
            const setLastSocketError = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                setConnectionStatus,
                setLastSocketError,
            });
            renderNavBar();

            getSocketHandler('disconnect')('transport close');

            expect(setConnectionStatus).toHaveBeenCalledWith('reconnecting');
            expect(setLastSocketError).toHaveBeenCalledWith('transport close');
        });

        it('handles "connect_error" by surfacing the error message and showing a toast', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            const setLastSocketError = vi.fn();
            useConnectionState.mockReturnValue({
                ...baseState,
                setIsConnected,
                setConnectionStatus,
                setLastSocketError,
            });
            renderNavBar();

            getSocketHandler('connect_error')(new Error('timeout'));

            expect(setIsConnected).toHaveBeenCalledWith(false);
            expect(setConnectionStatus).toHaveBeenCalledWith('error');
            expect(setLastSocketError).toHaveBeenCalledWith('timeout');
            expect(toast.error).toHaveBeenCalledWith('Connection failed: timeout', expect.any(Object));
        });

        it('handles the socket.io "reconnect_attempt" event by setting a reconnecting status', () => {
            const setConnectionStatus = vi.fn();
            useConnectionState.mockReturnValue({ ...baseState, setConnectionStatus });
            renderNavBar();

            getIoHandler('reconnect_attempt')();

            expect(setConnectionStatus).toHaveBeenCalledWith('reconnecting');
        });

        it('handles "notUnique" by disconnecting state and showing a toast', () => {
            const setIsConnected = vi.fn();
            const setConnectionStatus = vi.fn();
            useConnectionState.mockReturnValue({ ...baseState, setIsConnected, setConnectionStatus });
            renderNavBar();

            getSocketHandler('notUnique')();

            expect(setIsConnected).toHaveBeenCalledWith(false);
            expect(setConnectionStatus).toHaveBeenCalledWith('disconnected');
            expect(toast.error).toHaveBeenCalledWith('Username already taken', expect.any(Object));
        });
    });
});