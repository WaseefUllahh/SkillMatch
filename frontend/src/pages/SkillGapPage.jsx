import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  TrendingUp,
  UserCircle,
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
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import useActiveProfile from "../hooks/useActiveProfile";
import { fetchJobCategories, fetchSkillGapAnalysis } from "../services/api";

export default function SkillGapPage() {
  const { refreshVersion } = useOutletContext();
  const { activeProfile, loading: profileLoading } = useActiveProfile();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [gapData, setGapData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchJobCategories()
      .then((cats) => setCategories(cats || []))
      .catch(() => {});
  }, [refreshVersion]);

  useEffect(() => {
    if (activeProfile && !selectedCategory) {
      setSelectedCategory(activeProfile.target_category || "All Categories");
    }
  }, [activeProfile, selectedCategory]);

  const loadSkillGaps = useCallback(async () => {
    if (!activeProfile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const catParam = selectedCategory || activeProfile.target_category || "All Categories";
      const data = await fetchSkillGapAnalysis(activeProfile.id, catParam);
      setGapData(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to load skill gap analysis."
      );
    } finally {
      setLoading(false);
    }
  }, [activeProfile, selectedCategory]);

  useEffect(() => {
    loadSkillGaps();
  }, [loadSkillGaps, refreshVersion]);

  if (profileLoading) {
    return (
      <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
    );
  }

  if (!activeProfile) {
    return (
      <div>
        <PageHeader
          title="Skill Gap Analysis"
          description="Compare your current technical skills against real job-market demand in your target field."
        />
        <EmptyState
          icon={UserCircle}
          title="Create Your Profile First"
          description="Add your skills on the My Profile page to identify the highest-demand missing skills for your target career."
          action={
            <Link
              to="/profile"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to My Profile
            </Link>
          }
        />
      </div>
    );
  }

  const missingChartData = (gapData?.missing_skills_ranked || [])
    .slice(0, 12)
    .map((item) => ({
      name: item.skill_name,
      jobs: item.demand_count,
      pct: item.demand_pct,
    }));

  return (
    <div>
      <PageHeader
        title="Skill Gap Analysis"
        description={`Comparing ${activeProfile.full_name}'s skills against real market demand.`}
        actions={
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="All Categories">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        }
      />

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : loading || !gapData ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Jobs Analyzed ({gapData.selected_category})
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {gapData.jobs_analyzed}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {gapData.jobs_with_skills} with extracted skills
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Avg. Skill Overlap
              </p>
              <p className="mt-2 text-3xl font-bold text-blue-600">
                {gapData.average_match_pct}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across matchable jobs in category
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Your In-Demand Skills
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {gapData.candidate_skills_in_demand.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Matched in active postings
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Top Missing Skills Found
              </p>
              <p className="mt-2 text-3xl font-bold text-rose-600">
                {gapData.missing_skills_ranked.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ranked by job demand frequency
              </p>
            </div>
          </div>

          {/* Priority Learning Insights */}
          {gapData.top_recommendations.length > 0 && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <Lightbulb className="h-4 w-4 text-amber-600" />
                Practical Skill-Gap Insights for {gapData.selected_category}
              </div>
              <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-xs text-amber-900 sm:grid-cols-2">
                {gapData.top_recommendations.map((rec) => (
                  <li key={rec} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Chart: Top Missing Skills by Demand Frequency */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Most Frequently Demanded Missing Skills
                </h2>
                <p className="text-xs text-slate-500">
                  Number of real {gapData.selected_category} listings requesting
                  skills not yet on your profile.
                </p>
              </div>
              <TrendingUp className="h-5 w-5 text-rose-500" />
            </div>

            {missingChartData.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No missing skills found for this category!
              </p>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={missingChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(val, _name, props) => [
                        `${val} jobs (${props.payload.pct}%)`,
                        "Demand",
                      ]}
                    />
                    <Bar
                      dataKey="jobs"
                      fill="#e11d48"
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Two-Column Breakdown: Skills You Have vs Skills You're Missing */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Have */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Skills You Already Have ({gapData.candidate_skills_in_demand.length})
              </h3>
              <div className="mt-4 space-y-2.5">
                {gapData.candidate_skills_in_demand.length === 0 ? (
                  <p className="text-xs italic text-slate-500">
                    None of your current skills appeared in this category's
                    listings yet.
                  </p>
                ) : (
                  gapData.candidate_skills_in_demand.slice(0, 15).map((item) => (
                    <div key={item.skill_name}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {item.skill_name}
                        </span>
                        <span className="text-slate-500">
                          {item.demand_count} jobs ({item.demand_pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(100, item.demand_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Missing */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-800">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                Priority Missing Skills ({gapData.missing_skills_ranked.length})
              </h3>
              <div className="mt-4 space-y-2.5">
                {gapData.missing_skills_ranked.length === 0 ? (
                  <p className="text-xs italic text-slate-500">
                    You cover every extracted skill in this category!
                  </p>
                ) : (
                  gapData.missing_skills_ranked.slice(0, 15).map((item) => (
                    <div key={item.skill_name}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {item.skill_name}
                          {item.skill_category && (
                            <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                              · {item.skill_category}
                            </span>
                          )}
                        </span>
                        <span className="text-slate-500">
                          {item.demand_count} jobs ({item.demand_pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-rose-500"
                          style={{ width: `${Math.min(100, item.demand_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
