import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  FileCode2,
  FlaskConical,
  Scale,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import {
  fetchDataScienceMetrics,
  fetchDataScienceModels,
  fetchDataScienceSummary,
} from "../services/api";

export default function DataScienceLabPage() {
  const [summary, setSummary] = useState(null);
  const [modelsData, setModelsData] = useState(null);
  const [metricsData, setMetricsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      fetchDataScienceSummary(),
      fetchDataScienceModels(),
      fetchDataScienceMetrics(),
    ])
      .then(([sumRes, modRes, metRes]) => {
        setSummary(sumRes);
        setModelsData(modRes);
        setMetricsData(metRes);
      })
      .catch((err) => {
        setError(
          err.response?.data?.detail ||
            "Unable to load exported Colab Data Science artifacts."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div>
        <PageHeader
          title="Data Science Lab"
          description="Academic demonstration of preprocessing, statistics, and ML experiments exported from Google Colab."
        />
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          {error}
        </div>
      </div>
    );
  }

  const ds = summary.dataset_summary || {};
  const fe = summary.feature_engineering || {};
  const stats = summary.statistics || {};
  const skillStats = stats.skill_count || {};
  const probs = stats.empirical_probabilities || {};
  const distinction = summary.matching_vs_ml_distinction || {};
  const models = metricsData?.models || {};
  const knn = models.knn || {};
  const logReg = models.logistic_regression || {};
  const linReg = models.linear_regression || {};

  const knnChartData = (knn.experiments || []).map((exp) => ({
    label: `${exp.metric.split(" ")[0]} (k=${exp.k})`,
    accuracy: Number((exp.accuracy * 100).toFixed(1)),
    f1: Number((exp.f1_weighted * 100).toFixed(1)),
  }));

  const missingRows = Object.entries(summary.missing_values || {}).map(
    ([col, info]) => ({
      column: col,
      missing_count: info.missing_count,
      missing_pct: info.missing_pct,
    })
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Science Lab"
        description="Genuine experimental results exported from the 12 Google Colab notebooks — zero fabricated metrics."
        actions={
          <StatusBadge
            label={`Exported ${new Date(summary.exported_at).toLocaleDateString()}`}
            variant="info"
            showDot
          />
        }
      />

      {/* Core Viva Distinction Banner */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <Scale className="h-4 w-4 text-emerald-600" />
            1. Deterministic Job Matching Engine (Production)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
            {distinction.deterministic_matching}
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
            <FlaskConical className="h-4 w-4 text-blue-600" />
            2. Experimental Machine Learning Models (Academic Colab)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-blue-800">
            {distinction.experimental_ml}
          </p>
        </div>
      </div>

      {/* Dataset & Preprocessing Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Clean Dataset</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {ds.total_records}
          </p>
          <p className="text-[11px] text-slate-500">Unique real jobs</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Duplicates Removed
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {ds.duplicates_removed}
          </p>
          <p className="text-[11px] text-slate-500">SHA-256 deduplication</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Jobs With Skills
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {ds.jobs_with_extracted_skills}
          </p>
          <p className="text-[11px] text-slate-500">
            Avg {ds.avg_skills_per_job} skills / job
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Skill Dictionary</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">
            {ds.unique_extracted_skills} / {ds.dictionary_size}
          </p>
          <p className="text-[11px] text-slate-500">Active / Standardized</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Engineered Features
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">
            {fe.total_engineered_features}
          </p>
          <p className="text-[11px] text-slate-500">
            {fe.binary_skill_dimensions} binary skills + 4 meta
          </p>
        </div>
      </div>

      {/* Missing Values + Statistics & Probability */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Database className="h-4 w-4 text-slate-500" />
            Missing-Value Audit (Real Dataset)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Real API missingness preserved transparently (never fabricated).
          </p>
          <div className="mt-4 space-y-2.5">
            {missingRows.map((row) => (
              <div key={row.column}>
                <div className="flex items-center justify-between text-xs">
                  <code className="font-medium text-slate-800">
                    {row.column}
                  </code>
                  <span className="text-slate-600">
                    {row.missing_count} missing ({row.missing_pct}%)
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      row.missing_pct > 50 ? "bg-amber-500" : "bg-blue-500"
                    }`}
                    style={{ width: `${Math.min(100, row.missing_pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Descriptive Statistics &amp; Empirical Probability
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Computed on <code>skill_count</code> and dataset indicators
            (Notebook 07).
          </p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              ["Mean", skillStats.mean],
              ["Median", skillStats.median],
              ["Mode", skillStats.mode],
              ["Std Dev", skillStats.std_dev],
              ["Variance", skillStats.variance],
              ["Range", `${skillStats.min}–${skillStats.max}`],
            ].map(([label, val]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">{label}</p>
                <p className="mt-0.5 text-base font-bold text-slate-900">
                  {val}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
            <div className="flex justify-between">
              <span>P(Remote Job)</span>
              <span className="font-semibold">
                {((probs.p_remote || 0) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>P(Has ≥ 1 Extracted Skill)</span>
              <span className="font-semibold">
                {((probs.p_has_skills || 0) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>P(Has Explicit Salary)</span>
              <span className="font-semibold">
                {((probs.p_has_salary || 0) * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Model 1: KNN & Distance Measures */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Cpu className="h-4 w-4 text-blue-600" />
              Model 1 — K-Nearest Neighbors (KNN) &amp; Distance Measures
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Evaluated across Euclidean (L2), Manhattan (L1), and
              Minkowski (p=3) metrics for K = 3, 5, 7, 9 (Notebook 09).
            </p>
          </div>
          {knn.best_config && (
            <StatusBadge
              label={`Best: ${knn.best_config.metric}, K=${knn.best_config.k} (${(
                knn.best_config.accuracy * 100
              ).toFixed(1)}% Acc)`}
              variant="success"
            />
          )}
        </div>

        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={knnChartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                angle={-25}
                textAnchor="end"
                height={55}
                tick={{ fontSize: 10 }}
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
              <Tooltip formatter={(val) => `${val}%`} />
              <Legend />
              <Bar dataKey="accuracy" name="Accuracy (%)" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="f1" name="Weighted F1 (%)" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Model 2 & Model 3: Logistic Regression & Linear Regression */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Logistic Regression */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Model 2 — Logistic Regression
            </h2>
            <StatusBadge label="Valid Experiment" variant="success" />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Multi-class job-category classification using balanced class weights
            ({logReg.train_size} train / {logReg.test_size} test records,
            Notebook 10).
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Accuracy", `${((logReg.accuracy || 0) * 100).toFixed(1)}%`],
              [
                "Precision",
                `${((logReg.precision_weighted || 0) * 100).toFixed(1)}%`,
              ],
              ["Recall", `${((logReg.recall_weighted || 0) * 100).toFixed(1)}%`],
              ["F1-Score", `${((logReg.f1_weighted || 0) * 100).toFixed(1)}%`],
            ].map(([label, val]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">{label}</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900">{val}</p>
              </div>
            ))}
          </div>

          {logReg.confusion_matrix && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Confusion Matrix (Rows = Actual, Columns = Predicted)
              </p>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600">
                      <th className="border border-slate-200 px-2 py-1.5 text-left">
                        Actual \ Pred
                      </th>
                      {logReg.confusion_matrix.labels.map((lbl) => (
                        <th
                          key={lbl}
                          className="border border-slate-200 px-2 py-1.5 font-medium"
                          title={lbl}
                        >
                          {lbl.split(" ")[0]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logReg.confusion_matrix.matrix.map((row, rIdx) => (
                      <tr key={logReg.confusion_matrix.labels[rIdx]}>
                        <td className="border border-slate-200 bg-slate-50 px-2 py-1.5 text-left font-medium text-slate-700">
                          {logReg.confusion_matrix.labels[rIdx]}
                        </td>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`border border-slate-200 px-2 py-1.5 ${
                              rIdx === cIdx && cell > 0
                                ? "bg-blue-50 font-bold text-blue-700"
                                : "text-slate-600"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Linear Regression */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Model 3 — Linear Regression (Salary)
            </h2>
            <StatusBadge label="Limited Sample" variant="warning" />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Exploratory salary prediction strictly on{" "}
            <strong>
              {linReg.valid_salary_records} / {linReg.total_jobs_in_dataset}
            </strong>{" "}
            real listings ({linReg.salary_coverage_pct}% coverage, Notebook 11).
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">MAE</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                ${Number(linReg.mae || 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">RMSE</p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                ${Number(linReg.rmse || 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">R² Score</p>
              <p className="mt-0.5 text-lg font-bold text-amber-700">
                {linReg.r2}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-medium text-slate-500">
                Train / Test Split
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {linReg.train_size} / {linReg.test_size}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Honest Academic Limitation</p>
              <p className="mt-1 leading-relaxed">{linReg.limitation_note}</p>
            </div>
          </div>

          {/* Exported Artifacts List */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <FileCode2 className="h-3.5 w-3.5 text-slate-500" />
              Loaded Colab Artifacts in <code>backend/artifacts/</code>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(summary.artifact_files || []).map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Plain-Language Model Summary Table */}
      {modelsData?.models && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Plain-Language Model Summary (Viva Reference)
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {modelsData.models.map((m) => (
              <div key={m.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">
                    {m.name}
                  </p>
                  <StatusBadge
                    label={m.status === "valid" ? "Valid" : "Limited Sample"}
                    variant={m.status === "valid" ? "success" : "warning"}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {m.plain_explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
