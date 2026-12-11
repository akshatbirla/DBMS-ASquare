import axios from 'axios';

const TOKEN_KEY = 'festora_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.message ||
      'Network error';
    const enhanced = new Error(message);
    enhanced.status = error.response?.status;
    enhanced.details = error.response?.data?.details;
    return Promise.reject(enhanced);
  }
);

export { TOKEN_KEY };
export default api;
