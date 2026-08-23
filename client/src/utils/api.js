import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('echovox_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Pass demo bypass header if active in localStorage
  const demoBypass = localStorage.getItem('echovox_demo_bypass');
  if (demoBypass === 'true') {
    config.headers['x-demo-bypass'] = 'true';
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if expired
      if (localStorage.getItem('echovox_token')) {
        localStorage.removeItem('echovox_token');
        localStorage.removeItem('echovox_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
