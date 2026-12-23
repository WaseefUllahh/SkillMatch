import React, { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  FlaskConical,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Target,
  TrendingUp,
  UserCircle,
  X,
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import useApiHealth from "../hooks/useApiHealth";
import { triggerJobRefresh } from "../services/api";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/jobs", label: "Job Explorer", icon: Briefcase },
  { to: "/profile", label: "My Profile", icon: UserCircle },
  { to: "/matches", label: "Job Matches", icon: Target },
  { to: "/skill-gap", label: "Skill Gap Analysis", icon: TrendingUp },
  { to: "/insights", label: "Market Insights", icon: BarChart3 },
  { to: "/data-science", label: "Data Science Lab", icon: FlaskConical },
];

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshBanner, setRefreshBanner] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const { health, loading, error, checkHealth } = useApiHealth();

  const handleRefreshJobs = async () => {
    setRefreshing(true);
    setRefreshBanner(null);
    try {
      const result = await triggerJobRefresh();
      setRefreshBanner({
        type: "success",
        text: `Refresh complete: ${result.total_inserted} new jobs added (${result.total_duplicates_skipped} duplicates skipped). Total in database: ${result.total_jobs_in_db}.`,
      });
      await checkHealth();
      setRefreshVersion((v) => v + 1);
    } catch (err) {
      setRefreshBanner({
        type: "error",
        text:
          err.response?.data?.detail ||
          "Job refresh failed. Check that the backend is running and has internet access.",
      });
    } finally {
      setRefreshing(false);
    }
  };

  const renderNavLinks = (onNavigate) => (
    <nav className="mt-4 flex-1 space-y-1 px-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white shadow-sm">
              SM
            </div>
            <div>
              <span className="block text-base font-bold leading-tight text-slate-900">
                SkillMatch
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Job & Skill Gap Analyzer
              </span>
            </div>
          </div>
          <button
            type="button"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {renderNavLinks(() => setSidebarOpen(false))}

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Transparent Matching</p>
            <p className="mt-1 leading-relaxed">
              Match scores reflect required skill overlap, never hiring
              probability.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-500">
              BSCS Data Science Platform
            </span>
          </div>

          <div className="flex items-center gap-3">
            {loading ? (
              <StatusBadge label="Checking API..." variant="neutral" />
            ) : health?.database_connected ? (
              <StatusBadge
                label="API & SQLite Connected"
                variant="success"
                showDot
              />
            ) : (
              <StatusBadge label="API Offline" variant="error" showDot />
            )}

            <button
              type="button"
              onClick={handleRefreshJobs}
              disabled={refreshing || !health?.database_connected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              title="Fetch latest real job listings from public APIs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{refreshing ? "Collecting..." : "Refresh Jobs"}</span>
            </button>
          </div>
        </header>

        {refreshBanner && (
          <div
            className={`flex items-center justify-between border-b px-4 py-2.5 text-xs font-medium sm:px-6 ${
              refreshBanner.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{refreshBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshBanner(null)}
              className="ml-4 rounded p-0.5 hover:bg-black/5"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet
              context={{
                health,
                healthLoading: loading,
                healthError: error,
                checkHealth,
                refreshVersion,
                handleRefreshJobs,
                refreshing,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
