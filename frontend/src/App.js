import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import DashboardPage from "./pages/DashboardPage";
import DataScienceLabPage from "./pages/DataScienceLabPage";
import JobExplorerPage from "./pages/JobExplorerPage";
import JobMatchesPage from "./pages/JobMatchesPage";
import MarketInsightsPage from "./pages/MarketInsightsPage";
import ProfilePage from "./pages/ProfilePage";
import SkillGapPage from "./pages/SkillGapPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="jobs" element={<JobExplorerPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="matches" element={<JobMatchesPage />} />
        <Route path="skill-gap" element={<SkillGapPage />} />
        <Route path="insights" element={<MarketInsightsPage />} />
        <Route path="data-science" element={<DataScienceLabPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
