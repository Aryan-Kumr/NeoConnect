import axios, { AxiosError, AxiosInstance } from "axios";

/**
 * Axios instance shared by every domain client (authApi, casesApi, etc.).
 *
 * - `withCredentials: true` is mandatory for cookie-based auth — the browser
 *   only sends the httpOnly cookie cross-origin when this flag is set.
 * - We do NOT touch the token in JS. The backend issues the cookie at login
 *   and clears it at logout. The browser handles the rest.
 * - On 401, we redirect to /auth/login UNLESS the failing request was
 *   /auth/me (which is the boot-time "are we logged in?" probe — a 401
 *   there is expected, not an error to bounce on).
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    if (
      err.response?.status === 401 &&
      typeof window !== "undefined" &&
      !err.config?.url?.endsWith("/auth/me") &&
      !window.location.pathname.startsWith("/auth")
    ) {
      window.location.href = "/auth/login";
    }
    return Promise.reject(err);
  }
);

export default apiClient;
