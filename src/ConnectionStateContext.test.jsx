import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, renderHook } from '@testing-library/react';
import { ConnectionStateProvider, useConnectionState } from './ConnectionStateContext.jsx';

const TestConsumer = () => {
    const state = useConnectionState();
    return (
        <div>
            <span data-testid="isConnected">{String(state.isConnected)}</span>
            <span data-testid="connectionStatus">{state.connectionStatus}</span>
            <span data-testid="lastSocketError">{state.lastSocketError}</span>
            <span data-testid="lastConnectedAt">{state.lastConnectedAt}</span>
            <span data-testid="playerName">{state.playerName}</span>
            <button onClick={() => state.setIsConnected(true)}>connect</button>
            <button onClick={() => state.setConnectionStatus('connected')}>setConnected</button>
            <button onClick={() => state.setConnectionStatus('connecting')}>setConnecting</button>
            <button onClick={() => state.setLastSocketError('boom error')}>setError</button>
            <button onClick={() => state.setLastSocketError('')}>clearError</button>
            <button onClick={() => state.setLastConnectedAt('12:00:00')}>setConnectedAt</button>
        </div>
    );
};

describe('ConnectionStateContext', () => {
    describe('ConnectionStateProvider default values', () => {
        it('initializes connectionStatus to "disconnected"', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            expect(screen.getByTestId('connectionStatus')).toHaveTextContent('disconnected');
        });

        it('initializes lastSocketError to an empty string', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            expect(screen.getByTestId('lastSocketError')).toHaveTextContent('');
        });

        it('initializes lastConnectedAt to an empty string', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            expect(screen.getByTestId('lastConnectedAt')).toHaveTextContent('');
        });

        it('initializes isConnected to false', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            expect(screen.getByTestId('isConnected')).toHaveTextContent('false');
        });

        it('still initializes pre-existing state such as playerName', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            expect(screen.getByTestId('playerName')).toHaveTextContent('');
        });
    });

    describe('state updates', () => {
        it('updates connectionStatus via setConnectionStatus', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            fireEvent.click(screen.getByText('setConnecting'));
            expect(screen.getByTestId('connectionStatus')).toHaveTextContent('connecting');

            fireEvent.click(screen.getByText('setConnected'));
            expect(screen.getByTestId('connectionStatus')).toHaveTextContent('connected');
        });

        it('updates lastSocketError via setLastSocketError', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            fireEvent.click(screen.getByText('setError'));
            expect(screen.getByTestId('lastSocketError')).toHaveTextContent('boom error');

            fireEvent.click(screen.getByText('clearError'));
            expect(screen.getByTestId('lastSocketError')).toHaveTextContent('');
        });

        it('updates lastConnectedAt via setLastConnectedAt', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            fireEvent.click(screen.getByText('setConnectedAt'));
            expect(screen.getByTestId('lastConnectedAt')).toHaveTextContent('12:00:00');
        });

        it('updates isConnected independently from connectionStatus', () => {
            render(
                <ConnectionStateProvider>
                    <TestConsumer />
                </ConnectionStateProvider>
            );
            fireEvent.click(screen.getByText('connect'));
            expect(screen.getByTestId('isConnected')).toHaveTextContent('true');
            expect(screen.getByTestId('connectionStatus')).toHaveTextContent('disconnected');
        });
    });

    describe('useConnectionState hook', () => {
        it('returns undefined when used outside of a ConnectionStateProvider', () => {
            const { result } = renderHook(() => useConnectionState());
            expect(result.current).toBeUndefined();
        });

        it('exposes setter functions alongside their state values when used within the provider', () => {
            const { result } = renderHook(() => useConnectionState(), {
                wrapper: ConnectionStateProvider,
            });
            expect(result.current.connectionStatus).toBe('disconnected');
            expect(typeof result.current.setConnectionStatus).toBe('function');
            expect(result.current.lastSocketError).toBe('');
            expect(typeof result.current.setLastSocketError).toBe('function');
            expect(result.current.lastConnectedAt).toBe('');
            expect(typeof result.current.setLastConnectedAt).toBe('function');
        });
    });
});