import React, { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Info,
  MapPin,
  Target,
  UserCircle,
  XCircle,
} from "lucide-react";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import useActiveProfile from "../hooks/useActiveProfile";
import {
  fetchJobCategories,
  fetchJobLocations,
  fetchJobMatches,
} from "../services/api";

export default function JobMatchesPage() {
  const { refreshVersion } = useOutletContext();
  const { activeProfile, loading: profileLoading } = useActiveProfile();

  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [remote, setRemote] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [minMatch, setMinMatch] = useState("0");

  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    Promise.all([fetchJobCategories(), fetchJobLocations()])
      .then(([cats, locs]) => {
        setCategories(cats || []);
        setLocations(locs || []);
      })
      .catch(() => {});
  }, [refreshVersion]);

  const loadMatches = useCallback(async () => {
    if (!activeProfile?.id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchJobMatches(activeProfile.id, {
        category,
        location,
        remote: remote === "" ? undefined : remote === "true",
        employment_type: employmentType,
        min_match: Number(minMatch) || 0,
        limit: 60,
      });
      setMatchData(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to compute job matches."
      );
    } finally {
      setLoading(false);
    }
  }, [activeProfile, category, location, remote, employmentType, minMatch]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches, refreshVersion]);

  const getScoreStyle = (pct) => {
    if (pct >= 70)
      return {
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        bar: "bg-emerald-500",
      };
    if (pct >= 40)
      return {
        badge: "bg-blue-50 text-blue-700 border-blue-200",
        bar: "bg-blue-500",
      };
    return {
      badge: "bg-amber-50 text-amber-700 border-amber-200",
      bar: "bg-amber-500",
    };
  };

  if (profileLoading) {
    return (
      <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
    );
  }

  if (!activeProfile) {
    return (
      <div>
        <PageHeader
          title="Job Matches"
          description="Transparent skill-based job ranking using your candidate profile."
        />
        <EmptyState
          icon={UserCircle}
          title="Create Your Profile First"
          description="Set up your candidate profile and add your technical skills so SkillMatch can compare them against real job requirements."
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

  return (
    <div>
      <PageHeader
        title="Job Matches"
        description={`Ranked opportunities for ${activeProfile.full_name} (${activeProfile.skills.length} skills on profile).`}
        actions={
          <Link
            to="/profile"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Edit My Skills
          </Link>
        }
      />

      {/* Transparent Formula Disclaimer */}
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <p className="font-semibold">
            Transparent Deterministic Matching Formula
          </p>
          <p className="mt-0.5 leading-relaxed text-blue-800">
            <strong>
              Skill Match % = (Matched Required Skills / Total Required Skills)
              × 100
            </strong>
            . An 80% score means you hold 80% of the identified required skills
            — it does <em>not</em> represent your probability of getting hired.
            {matchData?.unmatchable_jobs_excluded > 0 && (
              <span>
                {" "}
                ({matchData.unmatchable_jobs_excluded} listings without
                extracted skills were excluded to avoid misleading scores.)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          value={remote}
          onChange={(e) => setRemote(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">Remote & Onsite</option>
          <option value="true">Remote Only</option>
          <option value="false">Onsite / Hybrid</option>
        </select>

        <select
          value={employmentType}
          onChange={(e) => setEmploymentType(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">All Employment Types</option>
          <option value="Full-time">Full-time</option>
          <option value="Part-time">Part-time</option>
          <option value="Contract">Contract</option>
          <option value="Internship">Internship</option>
        </select>

        <select
          value={minMatch}
          onChange={(e) => setMinMatch(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="0">Any Match % (0%+)</option>
          <option value="25">25%+ Match</option>
          <option value="50">50%+ Match</option>
          <option value="70">70%+ Match</option>
        </select>
      </div>

      {activeProfile.skills.length === 0 && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your profile currently has <strong>0 skills</strong>.{" "}
          <Link to="/profile" className="font-semibold underline">
            Add technical skills
          </Link>{" "}
          to see personalized match percentages above 0%.
        </div>
      )}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : !matchData?.items?.length ? (
        <EmptyState
          icon={Target}
          title="No Matching Jobs Found"
          description="Try lowering the minimum match percentage or clearing one of your filters."
        />
      ) : (
        <div className="space-y-4">
          {matchData.items.map((job) => {
            const pct = job.match_percentage ?? 0;
            const style = getScoreStyle(pct);
            return (
              <div
                key={job.job_id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {job.title}
                      </h3>
                      {job.is_remote && (
                        <StatusBadge label="Remote" variant="success" />
                      )}
                      {job.category && (
                        <StatusBadge label={job.category} variant="info" />
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {job.company_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.location || "Location not specified"}
                      </span>
                      <span className="text-slate-500">
                        {job.matched_count} of {job.total_required_skills}{" "}
                        required skills matched
                      </span>
                    </div>

                    {/* Matched & Missing Skills Breakdown */}
                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Matched Skills ({job.matched_count})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {job.matched_skills.length > 0 ? (
                            job.matched_skills.map((s) => (
                              <span
                                key={s}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs italic text-slate-400">
                              None matched yet
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                          <XCircle className="h-3.5 w-3.5" />
                          Missing Skills ({job.missing_count})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {job.missing_skills.length > 0 ? (
                            job.missing_skills.map((s) => (
                              <span
                                key={s}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs font-medium text-emerald-600">
                              All required skills matched!
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Match Score Box + Apply */}
                  <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:w-40 sm:flex-col sm:items-end">
                    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-lg font-bold ${style.badge}`}
                      >
                        {pct}%
                      </span>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${style.bar}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Skill Overlap
                      </p>
                    </div>

                    {job.source_url && (
                      <a
                        href={job.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                      >
                        Apply
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
