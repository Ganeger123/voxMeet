import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add a request interceptor to add the JWT token to headers
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export const authApi = {
    register: (userData: any) => api.post('/auth/register', userData),
    login: (credentials: any) => api.post('/auth/login', credentials),
};

export const serverApi = {
    getServers: () => api.get('/servers'),
    createServer: (serverData: any) => api.post('/servers', serverData),
    joinServer: (inviteCode: string) => api.post(`/servers/join/${inviteCode}`),
};

export const channelApi = {
    getChannels: (serverId: number) => api.get(`/servers/${serverId}/channels`),
    createChannel: (serverId: number, channelData: any) => api.post(`/servers/${serverId}/channels`, channelData),
};

export const messageApi = {
    getMessages: (channelId: number, limit: number = 50, offset: number = 0) =>
        api.get(`/channels/${channelId}/messages?limit=${limit}&offset=${offset}`),
};

export default api;
