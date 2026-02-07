// Discord MVP API Client
// This replaces Supabase with local Discord MVP backend
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const supabase = {
  // Dummy supabase object for compatibility with existing code
  // All auth is now handled via Discord MVP backend
  auth: {
    onAuthStateChange: (callback: any) => {
      // Check if user is logged in via JWT token
      const token = localStorage.getItem('token');
      if (token) {
        callback('SIGNED_IN', { user: { id: localStorage.getItem('user_id') } });
      } else {
        callback('SIGNED_OUT', null);
      }
      return { data: { subscription: null } };
    },
    signOut: async () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user_id');
      return { error: null };
    },
    getSession: async () => {
      const token = localStorage.getItem('token');
      return {
        data: { session: token ? { access_token: token } : null },
        error: null,
      };
    },
  },
};