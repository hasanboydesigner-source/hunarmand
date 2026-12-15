import axios from 'axios';
import { useAuthStore } from '../store/useStore';
import { startProgress, doneProgress } from '../motion/progress';

// Attach the signed-in user's token to every API request, sign out when the server rejects it,
// and drive the top progress thread (requests sent with { silent: true } are not shown).
let installed = false;

const finish = (config) => {
  if (config?.__progress) { config.__progress = false; doneProgress(); }
};

export function installHttpAuth() {
  if (installed) return;
  installed = true;

  axios.interceptors.request.use((config) => {
    const { token } = useAuthStore.getState();
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (!config.silent) { config.__progress = true; startProgress(); }
    return config;
  });

  axios.interceptors.response.use(
    (res) => { finish(res.config); return res; },
    (error) => {
      finish(error.config);
      const status = error.response?.status;
      const { token, logout } = useAuthStore.getState();
      // 401 = token expired/invalid; 403 with "bloklangan" = account banned.
      const banned = status === 403 && /bloklangan/i.test(error.response?.data?.message || '');
      if (token && (status === 401 || banned)) logout();
      return Promise.reject(error);
    },
  );
}
