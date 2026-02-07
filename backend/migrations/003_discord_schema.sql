-- Discord-like Schema for Servers, Channels, Roles, and Permissions
-- This migration adds the core Discord-like features to the backend

-- Create roles table (admin, moderator, member)
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  permissions JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default roles
INSERT INTO public.roles (name, description, permissions) VALUES
  ('admin', 'Full server access', '["create_channels", "delete_channels", "manage_roles", "manage_members", "delete_messages", "ban_members", "manage_server"]'),
  ('moderator', 'Moderate server content', '["manage_messages", "delete_messages", "manage_members"]'),
  ('member', 'Standard member access', '["send_messages", "read_messages", "edit_own_messages", "delete_own_messages"]')
ON CONFLICT (name) DO NOTHING;

-- Create servers table
CREATE TABLE IF NOT EXISTS public.servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code TEXT UNIQUE NOT NULL,
  public BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create channels table
CREATE TABLE IF NOT EXISTS public.channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  server_id UUID NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'text', -- text, voice, announcement
  position INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(server_id, name)
);

-- Create server_members table (user-server relationship with roles)
CREATE TABLE IF NOT EXISTS public.server_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  server_id UUID NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(server_id, user_id)
);

-- Create channel_members table (for private channels)
CREATE TABLE IF NOT EXISTS public.channel_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

-- Create invites table
CREATE TABLE IF NOT EXISTS public.invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  server_id UUID NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  created_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code TEXT UNIQUE NOT NULL,
  max_uses INTEGER,
  uses INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Update messages table to include channel reference and edit history
ALTER TABLE public.session_messages ADD COLUMN IF NOT EXISTS channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE;
ALTER TABLE public.session_messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.session_messages ADD COLUMN IF NOT EXISTS edited_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Create message_reactions table
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.session_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(message_id, user_id, emoji)
);

-- Create presence table for tracking online status per channel
CREATE TABLE IF NOT EXISTS public.presence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'online', -- online, offline, typing, idle
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, channel_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_servers_owner_id ON public.servers(owner_id);
CREATE INDEX IF NOT EXISTS idx_servers_invite_code ON public.servers(invite_code);
CREATE INDEX IF NOT EXISTS idx_channels_server_id ON public.channels(server_id);
CREATE INDEX IF NOT EXISTS idx_server_members_server_id ON public.server_members(server_id);
CREATE INDEX IF NOT EXISTS idx_server_members_user_id ON public.server_members(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_members_channel_id ON public.channel_members(channel_id);
CREATE INDEX IF NOT EXISTS idx_channel_members_user_id ON public.channel_members(user_id);
CREATE INDEX IF NOT EXISTS idx_invites_server_id ON public.invites(server_id);
CREATE INDEX IF NOT EXISTS idx_invites_invite_code ON public.invites(invite_code);
CREATE INDEX IF NOT EXISTS idx_presence_user_id ON public.presence(user_id);
CREATE INDEX IF NOT EXISTS idx_presence_channel_id ON public.presence(channel_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON public.message_reactions(message_id);

-- Enable RLS on all new tables
ALTER TABLE public.servers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for servers
CREATE POLICY "Users can view public servers"
  ON public.servers FOR SELECT
  USING (public = true OR auth.uid() IN (SELECT user_id FROM public.server_members WHERE server_id = servers.id));

CREATE POLICY "Users can create servers"
  ON public.servers FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Server owner can update server"
  ON public.servers FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Server owner can delete server"
  ON public.servers FOR DELETE
  USING (auth.uid() = owner_id);

-- RLS Policies for channels
CREATE POLICY "Members can view server channels"
  ON public.channels FOR SELECT
  USING (
    is_private = false AND 
    EXISTS (SELECT 1 FROM public.server_members WHERE server_id = channels.server_id AND user_id = auth.uid())
    OR
    EXISTS (SELECT 1 FROM public.channel_members WHERE channel_id = channels.id AND user_id = auth.uid())
  );

CREATE POLICY "Server admins can create channels"
  ON public.channels FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.server_members sm
      JOIN public.roles r ON sm.role_id = r.id
      WHERE sm.server_id = channels.server_id
      AND sm.user_id = auth.uid()
      AND (r.name = 'admin' OR r.name = 'moderator')
    )
  );

-- RLS Policies for server_members
CREATE POLICY "Users can view server members"
  ON public.server_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.server_members sm2
      WHERE sm2.server_id = server_members.server_id
      AND sm2.user_id = auth.uid()
    )
  );

CREATE POLICY "Server admins can manage members"
  ON public.server_members FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.server_members sm
      JOIN public.roles r ON sm.role_id = r.id
      WHERE sm.server_id = server_members.server_id
      AND sm.user_id = auth.uid()
      AND r.name = 'admin'
    )
  );

-- RLS Policies for invites
CREATE POLICY "Users can view server invites"
  ON public.invites FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.server_members
      WHERE server_id = invites.server_id
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Server admins can create invites"
  ON public.invites FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.server_members sm
      JOIN public.roles r ON sm.role_id = r.id
      WHERE sm.server_id = invites.server_id
      AND sm.user_id = auth.uid()
      AND r.name = 'admin'
    )
  );

-- RLS Policies for presence
CREATE POLICY "Users can view presence in their channels"
  ON public.presence FOR SELECT
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.channels c
      JOIN public.server_members sm ON c.server_id = sm.server_id
      WHERE c.id = presence.channel_id
      AND sm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own presence"
  ON public.presence FOR ALL
  USING (user_id = auth.uid());
