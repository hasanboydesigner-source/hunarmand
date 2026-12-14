import axios from 'axios';
import { useAuthStore } from '../store/useStore';

// Attach the signed-in user's token to every API request, and sign out when the server rejects it.
let installed = false;

export function installHttpAuth() {
  if (installed) return;
  installed = true;

  axios.interceptors.request.use((config) => {
    const { token } = useAuthStore.getState();
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  axios.interceptors.response.use(
    (res) => res,
    (error) => {
      const status = error.response?.status;
      const { token, logout } = useAuthStore.getState();
      // 401 = token expired/invalid; 403 with "bloklangan" = account banned.
      const banned = status === 403 && /bloklangan/i.test(error.response?.data?.message || '');
      if (token && (status === 401 || banned)) logout();
      return Promise.reject(error);
    },
  );
}
