import axios from 'axios';

const TOKEN_KEY = 'sweety_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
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
    const requestUrl = error.config?.url ?? '';
    const isAuthSubmission = /\/auth\/(login|register)\/?$/.test(requestUrl);
    if (error.response?.status === 401 && !isAuthSubmission) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export function register(name, email, password) {
  return api.post('/auth/register', { name, email, password }).then(({ data }) => data);
}

export function login(email, password) {
  return api.post('/auth/login', { email, password }).then(({ data }) => data);
}

export function getMe() {
  return api.get('/auth/me').then(({ data }) => data);
}

export function createReading(data) {
  return api.post('/readings', data).then(({ data: response }) => response);
}

export function listReadings(params = {}) {
  return api.get('/readings', { params }).then(({ data }) => data);
}

export function updateReading(id, data) {
  return api.put(`/readings/${id}`, data).then(({ data: response }) => response);
}

export function deleteReading(id) {
  return api.delete(`/readings/${id}`);
}

const REPORT_PATHS = {
  daily: '/reports/daily',
  'month-to-date': '/reports/month-to-date',
  monthly: '/reports/monthly',
};

export function getReport(type, date) {
  return api.get(REPORT_PATHS[type], { params: { date } }).then(({ data }) => data);
}

export function getErrorMessage(error) {
  return (
    error.response?.data?.error ??
    (error.response
      ? 'Something went wrong. Please try again.'
      : 'Cannot reach the server. Please try again.')
  );
}

export { TOKEN_KEY };
