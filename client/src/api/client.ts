import axios from "axios";

export const api = axios.create({ baseURL: "http://localhost:3000" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired session: go back to the login page
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config.url?.includes("/auth/login")) {
    localStorage.clear();
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export const errorText = (e: unknown): string =>
  (axios.isAxiosError(e) && e.response?.data?.error) || "Can't reach the server. Check that it is running.";
