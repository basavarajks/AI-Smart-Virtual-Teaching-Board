import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartboard_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 errors globally
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('smartboard_token');
      localStorage.removeItem('smartboard_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
};

export const lectureAPI = {
  start: (title) => API.post('/lectures/start', { title }),
  end: (id, data) => API.put(`/lectures/${id}/end`, data),
  getHistory: () => API.get('/lectures/history'),
  getOne: (id) => API.get(`/lectures/${id}`),
  saveBoard: (id, data) => API.post(`/lectures/${id}/save-board`, data),
  getSavedBoards: () => API.get('/lectures/my/saved-boards'),
  updateRecording: (id, path) => API.put(`/lectures/${id}/recording`, { recordingPath: path }),
};

export const uploadAPI = {
  uploadImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return API.post('/upload/image', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  uploadImages: (files) => {
    const form = new FormData();
    files.forEach((f) => form.append('images', f));
    return API.post('/upload/images', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  uploadRecording: (blob) => {
    const form = new FormData();
    form.append('recording', blob, 'recording.webm');
    return API.post('/upload/recording', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  deleteImage: (filename) => API.delete(`/upload/image/${filename}`),
};

export default API;
