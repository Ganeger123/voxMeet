import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8000';

class SocketService {
    private socket: Socket | null = null;

    connect() {
        const token = localStorage.getItem('token');
        this.socket = io(SOCKET_URL, {
            path: '/ws/socket.io',
            auth: { token },
            transports: ['websocket'],
        });

        this.socket.on('connect', () => {
            print('Connected to socket server');
        });

        this.socket.on('disconnect', () => {
            print('Disconnected from socket server');
        });
    }

    joinChannel(channelId: number) {
        if (this.socket) {
            this.socket.emit('join_channel', { channel_id: channelId });
        }
    }

    sendMessage(channelId: number, message: string) {
        if (this.socket) {
            this.socket.emit('send_message', { channel_id: channelId, message });
        }
    }

    onNewMessage(callback: (message: any) => void) {
        if (this.socket) {
            this.socket.on('new_message', callback);
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }
}

function print(msg: string) {
    console.log(`[SocketService] ${msg}`);
}

export const socketService = new SocketService();
