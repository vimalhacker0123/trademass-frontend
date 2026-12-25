import axios from "axios";

const DEFAULT_LOCAL_URL = "http://127.0.0.1:8080";
const DEFAULT_PROD_URL = "https://trademass-backend-java1.onrender.com";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? DEFAULT_LOCAL_URL : DEFAULT_PROD_URL);

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export const billApi = {
  getAll: () => api.get("/api/bills"),
  create: (data) => api.post("/api/bills", data),
  delete: (id) => api.delete(`/api/bills/${id}`),
  update: (id, data) => api.put(`/api/bills/${id}`, data),
  pay: (id, data) => api.patch(`/api/bills/${id}/pay`, data),
};

export default api;