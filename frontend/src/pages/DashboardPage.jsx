import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import { fetchDashboardAnalytics } from "../services/api";

export default function DashboardPage() {
  const { refreshVersion, healthError, checkHealth } = useOutletContext();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDashboardAnalytics();
      setData(res);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load dashboard analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshVersion]);

  const kpis = data?.kpis || {};
  const statCards = [
    {
      label: "Total Collected Jobs",
      value: kpis.total_jobs ?? 0,
      sub: "Real public API listings",
      icon: Briefcase,
      accent: "text-blue-600 bg-blue-50",
    },
    {
      label: "Hiring Companies",
      value: kpis.total_companies ?? 0,
      sub: "Unique employers in SQLite",
      icon: Building2,
      accent: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Extracted Skills",
      value: kpis.extracted_skills_count ?? 0,
      sub: "Active standardized skills",
      icon: Sparkles,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Remote Opportunities",
      value: kpis.remote_jobs ?? 0,
      sub: `${kpis.remote_pct ?? 0}% of total listings`,
      icon: Globe,
      accent: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Live overview of real collected job listings, in-demand skills, categories, and locations."
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/profile"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Profile
            </Link>
            <Link
              to="/matches"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              View Job Matches
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      {(healthError || error) && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="flex-1">
            <p className="font-semibold">Backend Connection Issue</p>
            <p className="mt-0.5 text-rose-700">{healthError || error}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              checkHealth();
              loadDashboard();
            }}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {label}
              </span>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {loading ? "—" : value.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row: Top Skills & Category Distribution */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Most In-Demand Skills
              </h2>
              <p className="text-xs text-slate-500">
                Top 10 technical skills extracted from real job descriptions.
              </p>
            </div>
            <Link
              to="/insights"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Full Insights →
            </Link>
          </div>
          <div className="h-72 w-full">
            {loading ? (
              <div className="h-full animate-pulse rounded-lg bg-slate-100" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data?.top_skills || []}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="skill"
                    width={105}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val, _n, p) => [
                      `${val} jobs (${p.payload.pct_of_jobs}%)`,
                      "Demand",
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#2563eb"
                    radius={[0, 5, 5, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Job Category Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Breakdown across the 9 technical categories in SQLite.
            </p>
          </div>
          <div className="h-72 w-full">
            {loading ? (
              <div className="h-full animate-pulse rounded-lg bg-slate-100" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data?.categories || []}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={135}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip formatter={(val) => [`${val} jobs`, "Count"]} />
                  <Bar
                    dataKey="count"
                    fill="#0f766e"
                    radius={[0, 5, 5, 0]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Locations + Latest Job Listings */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top Locations */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            Top Job Locations
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Most frequent hiring locations across collected listings.
          </p>
          <div className="mt-4 space-y-3">
            {(data?.locations || []).map((loc) => {
              const maxCount = data?.locations?.[0]?.count || 1;
              const widthPct = Math.round((loc.count / maxCount) * 100);
              return (
                <div key={loc.location}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate pr-2 font-medium text-slate-700">
                      {loc.location}
                    </span>
                    <span className="shrink-0 font-semibold text-slate-900">
                      {loc.count}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest Job Listings */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Latest Job Listings
              </h2>
              <p className="text-xs text-slate-500">
                Most recently published roles in the database.
              </p>
            </div>
            <Link
              to="/jobs"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Explore All →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.latest_jobs || []).map((job) => (
              <div
                key={job.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {job.title}
                    </p>
                    {job.is_remote && (
                      <StatusBadge label="Remote" variant="success" />
                    )}
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {job.company_name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {job.location || "Unspecified"}
                    </span>
                    {job.category && <span>{job.category}</span>}
                  </p>
                </div>
                {job.source_url && (
                  <a
                    href={job.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Apply
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
