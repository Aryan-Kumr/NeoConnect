import { apiClient } from "./client";

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post("/auth/login", { email, password }),
  me: () => apiClient.get("/auth/me"),
  logout: () => apiClient.post("/auth/logout"),
  register: (data: any) => apiClient.post("/auth/register", data),
};

// ─── Cases ────────────────────────────────────────────────────────────────────
export const casesApi = {
  list: (params?: any) => apiClient.get("/cases", { params }),
  get: (id: string) => apiClient.get(`/cases/${id}`),
  submit: (formData: FormData) =>
    apiClient.post("/cases", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  assign: (id: string, assignedTo: string) =>
    apiClient.patch(`/cases/${id}/assign`, { assignedTo }),
  updateStatus: (id: string, status: string, note?: string) =>
    apiClient.patch(`/cases/${id}/status`, { status, note }),
  addNote: (id: string, message: string) =>
    apiClient.post(`/cases/${id}/note`, { message }),
  track: (trackingId: string) => apiClient.get(`/cases/track/${trackingId}`),
};

// ─── Polls ────────────────────────────────────────────────────────────────────
export const pollsApi = {
  list: () => apiClient.get("/polls"),
  create: (data: any) => apiClient.post("/polls", data),
  vote: (id: string, optionIndex: number) =>
    apiClient.post(`/polls/${id}/vote`, { optionIndex }),
  close: (id: string) => apiClient.patch(`/polls/${id}/close`),
};

// ─── Hub ──────────────────────────────────────────────────────────────────────
export const hubApi = {
  getDigest: () => apiClient.get("/hub/digest"),
  createDigest: (data: any) => apiClient.post("/hub/digest", data),
  getImpact: () => apiClient.get("/hub/impact"),
  getMinutes: (search?: string) =>
    apiClient.get("/hub/minutes", { params: { search } }),
  uploadMinutes: (formData: FormData) =>
    apiClient.post("/hub/minutes", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsApi = {
  overview: () => apiClient.get("/analytics/overview"),
  heatmap: () => apiClient.get("/analytics/heatmap"),
  hotspots: () => apiClient.get("/analytics/hotspots"),
  escalationRisk: () => apiClient.get("/analytics/escalation-risk"),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersApi = {
  list: () => apiClient.get("/users"),
  getCaseManagers: () => apiClient.get("/users/casemanagers"),
  update: (id: string, data: any) => apiClient.patch(`/users/${id}`, data),
  deactivate: (id: string) => apiClient.delete(`/users/${id}`),
};

// ─── AI ───────────────────────────────────────────────────────────────────────
export const aiApi = {
  status: () => apiClient.get("/ai/status"),
  classify: (title: string, description: string) =>
    apiClient.post("/ai/classify", { title, description }),
  summarize: (id: string) => apiClient.post(`/ai/summarize/${id}`),
  suggestResponse: (id: string) => apiClient.post(`/ai/suggest-response/${id}`),
};

export { apiClient };
export default apiClient;
