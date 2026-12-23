import axios from "axios";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://127.0.0.1:8000";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    "Content-Type": "application/json",
  },
});

// System
export const fetchHealthStatus = async () => {
  const response = await apiClient.get("/api/health");
  return response.data;
};

// Jobs
export const fetchJobs = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined
    )
  );
  const response = await apiClient.get("/api/jobs", { params: cleanParams });
  return response.data;
};

export const fetchJobDetail = async (jobId) => {
  const response = await apiClient.get(`/api/jobs/${jobId}`);
  return response.data;
};

export const fetchJobCategories = async () => {
  const response = await apiClient.get("/api/jobs/categories");
  return response.data;
};

export const fetchJobLocations = async () => {
  const response = await apiClient.get("/api/jobs/locations");
  return response.data;
};

export const fetchCollectionLogs = async () => {
  const response = await apiClient.get("/api/jobs/collection-logs");
  return response.data;
};

export const triggerJobRefresh = async () => {
  const response = await apiClient.post("/api/jobs/refresh");
  return response.data;
};

// Skills & Profiles
export const fetchAllSkills = async () => {
  const response = await apiClient.get("/api/skills");
  return response.data;
};

export const fetchProfiles = async () => {
  const response = await apiClient.get("/api/profiles");
  return response.data;
};

export const fetchProfileById = async (profileId) => {
  const response = await apiClient.get(`/api/profiles/${profileId}`);
  return response.data;
};

export const createProfile = async (payload) => {
  const response = await apiClient.post("/api/profiles", payload);
  return response.data;
};

export const updateProfile = async (profileId, payload) => {
  const response = await apiClient.put(`/api/profiles/${profileId}`, payload);
  return response.data;
};

export const addSkillsToProfile = async (profileId, skillIds) => {
  const response = await apiClient.post(`/api/profiles/${profileId}/skills`, {
    skill_ids: skillIds,
  });
  return response.data;
};

export const removeSkillFromProfile = async (profileId, skillId) => {
  const response = await apiClient.delete(
    `/api/profiles/${profileId}/skills/${skillId}`
  );
  return response.data;
};

// Matching & Skill Gap
export const fetchJobMatches = async (profileId, params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined
    )
  );
  const response = await apiClient.get(`/api/matching/${profileId}`, {
    params: cleanParams,
  });
  return response.data;
};

export const fetchSkillGapAnalysis = async (profileId, category = "") => {
  const params = category ? { category } : {};
  const response = await apiClient.get(
    `/api/analytics/skill-gaps/${profileId}`,
    { params }
  );
  return response.data;
};

// Analytics & Insights (Phase 5)
export const fetchDashboardAnalytics = async () => {
  const response = await apiClient.get("/api/analytics/dashboard");
  return response.data;
};

export const fetchMarketInsights = async () => {
  const response = await apiClient.get("/api/analytics/market-insights");
  return response.data;
};

// Data Science Lab (Phase 5)
export const fetchDataScienceSummary = async () => {
  const response = await apiClient.get("/api/data-science/summary");
  return response.data;
};

export const fetchDataScienceModels = async () => {
  const response = await apiClient.get("/api/data-science/models");
  return response.data;
};

export const fetchDataScienceMetrics = async () => {
  const response = await apiClient.get("/api/data-science/metrics");
  return response.data;
};

export default apiClient;
