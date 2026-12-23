import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { DollarSign, Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/PageHeader";
import { fetchMarketInsights } from "../services/api";

const PIE_COLORS = ["#2563eb", "#94a3b8"];

export default function MarketInsightsPage() {
  const { refreshVersion } = useOutletContext();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMarketInsights();
      setInsights(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to load market insights."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights, refreshVersion]);

  const remotePieData = insights
    ? [
        { name: "Remote", value: insights.remote_split.remote },
        {
          name: "Onsite / Hybrid",
          value: insights.remote_split.onsite_or_hybrid,
        },
      ]
    : [];

  const sal = insights?.salary_statistics || {};

  return (
    <div>
      <PageHeader
        title="Market Insights"
        description="Interactive analytics across technical skill demand, job categories, remote trends, hiring companies, and valid salary records."
      />

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : loading || !insights ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Row 1: Top 15 Skills & Remote Split */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
              <h2 className="text-base font-semibold text-slate-900">
                Top 15 Most Demanded Technical Skills
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Frequency of standardized technical skills extracted across all{" "}
                {insights.total_jobs.toLocaleString()} real job listings.
              </p>
              <div className="mt-4 h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insights.top_skills}
                    layout="vertical"
                    margin={{ top: 5, right: 25, left: 15, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="skill"
                      width={115}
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
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Remote vs. Onsite / Hybrid
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {insights.remote_split.remote_pct}% of collected jobs are
                  explicitly marked as remote.
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={remotePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {remotePieData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => [`${val} jobs`, "Count"]} />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-center">
                <div className="rounded-lg bg-blue-50 p-2.5">
                  <p className="text-lg font-bold text-blue-700">
                    {insights.remote_split.remote}
                  </p>
                  <p className="text-[11px] font-medium text-blue-600">
                    Remote Jobs
                  </p>
                </div>
                <div className="rounded-lg bg-slate-100 p-2.5">
                  <p className="text-lg font-bold text-slate-800">
                    {insights.remote_split.onsite_or_hybrid}
                  </p>
                  <p className="text-[11px] font-medium text-slate-600">
                    Onsite / Hybrid
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Categories & Top Companies */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Jobs by Technical Category
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insights.categories}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={135}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#0f766e"
                      radius={[0, 5, 5, 0]}
                      barSize={16}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Top Hiring Companies
              </h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insights.top_companies}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="company"
                      width={130}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#4f46e5"
                      radius={[0, 5, 5, 0]}
                      barSize={15}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: Experience Levels & Locations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Experience Level Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Derived only from listings with explicit seniority or experience
                mentions.
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={insights.experience_levels}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#d97706"
                      radius={[5, 5, 0, 0]}
                      barSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Top Job Locations
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={insights.locations.slice(0, 8)}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="location"
                      width={135}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#0284c7"
                      radius={[0, 5, 5, 0]}
                      barSize={15}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 4: Valid-Only Salary Statistics */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Salary Statistics (Valid Explicit Records Only)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Computed strictly from {sal.valid_count || 0} of{" "}
                    {sal.total_jobs || 0} jobs ({sal.coverage_pct || 0}%
                    coverage) that publicly reported numeric annual salaries.
                  </p>
                </div>
              </div>
            </div>

            {sal.sufficient_data ? (
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Minimum</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    ${Number(sal.min_salary).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Median</p>
                  <p className="mt-1 text-xl font-bold text-emerald-700">
                    ${Number(sal.median_salary).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Mean</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    ${Number(sal.mean_salary).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Maximum</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    ${Number(sal.max_salary).toLocaleString()}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-600">
                Insufficient valid salary records to report summary statistics.
              </p>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Missing salaries are never fabricated or imputed. Summary
                numbers reflect only the transparent subset of employers who
                publish compensation ranges (primarily Ashby &amp; Remotive).
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
