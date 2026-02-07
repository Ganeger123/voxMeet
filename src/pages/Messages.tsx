import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, MessageCircle, Hash, Server } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { serverApi, channelApi, messageApi } from '@/services/api';
import { socketService } from '@/services/socket';

interface Channel {
  id: number;
  name: string;
  type: 'text' | 'voice';
  server_id: number;
}

interface Message {
  id: number;
  content: string;
  author_id: number;
  channel_id: number;
  created_at: string;
  is_deleted: boolean;
}

interface Server {
  id: number;
  name: string;
  icon?: string;
}

export default function Messages() {
  const { user } = useAuth();
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user) {
      socketService.connect();
      fetchServers();
    }
    return () => {
      socketService.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (selectedServer) {
      fetchChannels(selectedServer.id);
    }
  }, [selectedServer]);

  useEffect(() => {
    if (selectedChannel) {
      fetchMessages(selectedChannel.id);
      socketService.joinChannel(selectedChannel.id);

      const handleNewMessage = (msg: any) => {
        if (msg.channel_id === selectedChannel.id) {
          setMessages(prev => [...prev, msg]);
        }
      };

      socketService.onNewMessage(handleNewMessage);
    }
  }, [selectedChannel]);

  async function fetchServers() {
    try {
      const res = await serverApi.getServers();
      setServers(res.data);
      if (res.data.length > 0) {
        setSelectedServer(res.data[0]);
      } else {
        // Auto-create a demo server if none exist
        createDemoServer();
      }
    } catch (e) {
      console.error("Failed to fetch servers", e);
    } finally {
      setLoading(false);
    }
  }

  async function createDemoServer() {
    try {
      const res = await serverApi.createServer({ name: "Demo Server" });
      setServers([res.data]);
      setSelectedServer(res.data);
    } catch (e) {
      console.error("Failed to create demo server", e);
    }
  }

  async function fetchChannels(serverId: number) {
    try {
      const res = await channelApi.getChannels(serverId);
      setChannels(res.data);
      if (res.data.length > 0) {
        setSelectedChannel(res.data[0]);
      }
    } catch (e) {
      console.error("Failed to fetch channels", e);
    }
  }

  async function fetchMessages(channelId: number) {
    try {
      const res = await messageApi.getMessages(channelId);
      // Reverse messages to show oldest first? API usually returns newest first or based on query
      // My API returns order by created_at desc. I need to reverse for chat view usually.
      // Let's assume API returns standard list and we reverse here if needed.
      // Currently API returns desc. So [newest, ..., oldest].
      // Chat needs [oldest, ..., newest].
      setMessages(res.data.reverse());
    } catch (e) {
      console.error("Failed to fetch messages", e);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChannel || !user) return;

    setSending(true);

    // Send via socket
    socketService.sendMessage(selectedChannel.id, newMessage.trim());
    setNewMessage('');
    setSending(false);
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto h-[calc(100vh-8rem)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold mb-2">Messages</h1>
            <p className="text-muted-foreground">Chat in your servers</p>
          </div>
          {servers.length === 0 && !loading && (
            <Button onClick={createDemoServer}>Create Server</Button>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl shadow-card overflow-hidden h-[calc(100%-6rem)] flex"
        >
          {/* Server List (Simplified) */}
          <div className="w-20 bg-muted/30 border-r border-border flex flex-col items-center py-4 gap-4">
            {servers.map(srv => (
              <button
                key={srv.id}
                onClick={() => setSelectedServer(srv)}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${selectedServer?.id === srv.id ? 'bg-coral text-white' : 'bg-muted hover:bg-muted/80'}`}
                title={srv.name}
              >
                {srv.icon ? (
                  <img src={srv.icon} alt={srv.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <Server className="w-6 h-6" />
                )}
              </button>
            ))}
          </div>

          {/* Channels list */}
          <div className="w-64 border-r border-border flex flex-col">
            <div className="p-4 border-b border-border">
              <h2 className="font-semibold truncate">{selectedServer?.name || "Select Server"}</h2>
            </div>

            <ScrollArea className="flex-1 p-2">
              {channels.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => setSelectedChannel(channel)}
                  className={`w-full flex items-center gap-2 p-2 rounded-md mb-1 transition-colors ${selectedChannel?.id === channel.id ? 'bg-muted/50 text-foreground' : 'text-muted-foreground hover:bg-muted/30'
                    }`}
                >
                  <Hash className="w-4 h-4" />
                  <span>{channel.name}</span>
                </button>
              ))}
            </ScrollArea>
          </div>

          {/* Chat area */}
          <div className="flex-1 flex flex-col">
            {selectedChannel ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-border flex items-center gap-2">
                  <Hash className="w-5 h-5 text-muted-foreground" />
                  <div className="font-semibold">{selectedChannel.name}</div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.author_id === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] px-4 py-2 rounded-2xl ${msg.author_id === user?.id
                              ? 'bg-coral text-white rounded-tr-sm'
                              : 'bg-muted rounded-tl-sm'
                            }`}
                        >
                          <p>{msg.content}</p>
                          <p className={`text-xs mt-1 ${msg.author_id === user?.id ? 'text-white/70' : 'text-muted-foreground'
                            }`}>
                            {format(new Date(msg.created_at), 'h:mm a')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {/* Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-border flex gap-2">
                  <Input
                    placeholder={`Message #${selectedChannel.name}`}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="submit" variant="coral" disabled={sending || !newMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Select a channel</p>
                  <p className="text-sm">Start chatting with your community!</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
