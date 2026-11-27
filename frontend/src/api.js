import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api" : "/api");

const api = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json"
  }
});

export async function checkHealth() {
  const response = await api.get("/health");
  return response.data;
}

export async function createComplaint(data) {
  const response = await api.post("/complaints", data);
  return response.data;
}

export async function getComplaint(id) {
  const response = await api.get(`/complaints/${encodeURIComponent(id)}`);
  return response.data;
}

export async function getComplaints(params = {}) {
  const response = await api.get("/complaints", { params });
  return response.data;
}

export async function updateComplaintStatus(id, status, note) {
  const response = await api.patch(
    `/complaints/${encodeURIComponent(id)}/status`,
    { status, note }
  );
  return response.data;
}

export default api;
