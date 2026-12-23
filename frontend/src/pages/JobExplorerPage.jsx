import React, { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  Globe,
  MapPin,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import {
  fetchJobCategories,
  fetchJobDetail,
  fetchJobLocations,
  fetchJobs,
} from "../services/api";

const PAGE_SIZE = 15;

export default function JobExplorerPage() {
  const { refreshVersion, handleRefreshJobs, refreshing } = useOutletContext();

  const [jobs, setJobs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [remoteOnly, setRemoteOnly] = useState("");
  const [employmentType, setEmploymentType] = useState("");
  const [source, setSource] = useState("");

  // Filter options
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);

  // Job detail modal
  const [selectedJob, setSelectedJob] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadFilterOptions = useCallback(async () => {
    try {
      const [cats, locs] = await Promise.all([
        fetchJobCategories(),
        fetchJobLocations(),
      ]);
      setCategories(cats);
      setLocations(locs);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchJobs({
        search,
        category,
        location,
        remote: remoteOnly === "" ? undefined : remoteOnly === "true",
        employment_type: employmentType,
        source,
        page,
        page_size: PAGE_SIZE,
      });
      setJobs(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to load job listings from API."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category, location, remoteOnly, employmentType, source, page]);

  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions, refreshVersion]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs, refreshVersion]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setLocation("");
    setRemoteOnly("");
    setEmploymentType("");
    setSource("");
    setPage(1);
  };

  const openJobDetail = async (jobId) => {
    setDetailLoading(true);
    try {
      const data = await fetchJobDetail(jobId);
      setSelectedJob(data);
    } catch {
      setSelectedJob(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const formatDate = (iso) => {
    if (!iso) return "Date unavailable";
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Date unavailable";
    }
  };

  return (
    <div>
      <PageHeader
        title="Job Explorer"
        description={`Browse ${total.toLocaleString()} real job listings collected from Greenhouse, Lever, Ashby, Arbeitnow, and Remotive.`}
        actions={
          <button
            type="button"
            onClick={handleRefreshJobs}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh Jobs"}
          </button>
        }
      />

      {/* Search & Filters Bar */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 md:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search job title, company, location, or skill (e.g. Python, React, Data)..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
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
            onChange={(e) => {
              setLocation(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={remoteOnly}
            onChange={(e) => {
              setRemoteOnly(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="">Remote & Onsite</option>
            <option value="true">Remote Only</option>
            <option value="false">Onsite / Hybrid</option>
          </select>

          <select
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="">All Employment Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
            <option value="Internship">Internship</option>
          </select>

          <div className="flex gap-2">
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPage(1);
              }}
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              <option value="">All Sources</option>
              <option value="greenhouse">Greenhouse</option>
              <option value="lever">Lever</option>
              <option value="ashby">Ashby</option>
              <option value="arbeitnow">Arbeitnow</option>
              <option value="remotive">Remotive</option>
            </select>
            {(search ||
              category ||
              location ||
              remoteOnly ||
              employmentType ||
              source) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                title="Clear all filters"
              >
                <Filter className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No Matching Job Listings Found"
          description="Try clearing your filters or click Refresh Jobs to fetch real job listings from public job APIs."
          action={
            <button
              type="button"
              onClick={handleRefreshJobs}
              disabled={refreshing}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Refresh Jobs Now
            </button>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openJobDetail(job.id)}
                        className="text-left text-base font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {job.title}
                      </button>
                      {job.is_remote && (
                        <StatusBadge label="Remote" variant="success" />
                      )}
                      {job.category && (
                        <StatusBadge label={job.category} variant="info" />
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {job.company_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.location || "Location not specified"}
                      </span>
                      {job.employment_type && (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                          {job.employment_type}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(job.published_at)}
                      </span>
                      <span className="inline-flex items-center gap-1 capitalize text-slate-500">
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                        {job.source}
                      </span>
                    </div>

                    {/* Extracted Skills */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.skills.length > 0 ? (
                        job.skills.slice(0, 12).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs italic text-slate-400">
                          No standardized technical skills detected in
                          description
                        </span>
                      )}
                      {job.skills.length > 12 && (
                        <span className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-500">
                          +{job.skills.length - 12} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    {job.source_url ? (
                      <a
                        href={job.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                      >
                        Apply
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No URL</span>
                    )}
                    <button
                      type="button"
                      onClick={() => openJobDetail(job.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <span>
              Page <strong className="text-slate-900">{page}</strong> of{" "}
              <strong className="text-slate-900">{totalPages}</strong> (
              {total.toLocaleString()} total jobs)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Job Detail Modal */}
      {(selectedJob || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {detailLoading ? "Loading..." : selectedJob?.title}
                </h2>
                {selectedJob && (
                  <p className="mt-0.5 text-sm text-slate-600">
                    {selectedJob.company_name} ·{" "}
                    {selectedJob.location || "Location not specified"}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedJob && (
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="mb-4 flex flex-wrap gap-2">
                  {selectedJob.category && (
                    <StatusBadge label={selectedJob.category} variant="info" />
                  )}
                  {selectedJob.is_remote && (
                    <StatusBadge label="Remote" variant="success" />
                  )}
                  {selectedJob.experience_level && (
                    <StatusBadge
                      label={selectedJob.experience_level}
                      variant="neutral"
                    />
                  )}
                  {selectedJob.salary_raw && (
                    <StatusBadge
                      label={`Salary: ${selectedJob.salary_raw}`}
                      variant="warning"
                    />
                  )}
                </div>

                <div className="mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Extracted Required Skills ({selectedJob.skills.length})
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedJob.skills.length > 0 ? (
                      selectedJob.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs italic text-slate-500">
                        None extracted from dictionary.
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Original Job Description (Source: {selectedJob.source})
                  </h3>
                  <div className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    {selectedJob.description_raw.replace(/<[^>]+>/g, " ")}
                  </div>
                </div>
              </div>
            )}

            {selectedJob && (
              <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedJob(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                {selectedJob.source_url && (
                  <a
                    href={selectedJob.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Apply on Original Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
