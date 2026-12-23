import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  UserPlus,
  X,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import useActiveProfile from "../hooks/useActiveProfile";
import {
  addSkillsToProfile,
  createProfile,
  fetchAllSkills,
  fetchJobCategories,
  removeSkillFromProfile,
  updateProfile,
} from "../services/api";

const EXPERIENCE_LEVELS = [
  "Student / Fresher",
  "Entry / Intern",
  "Junior (1-2 years)",
  "Mid-Level (3-5 years)",
  "Senior (5+ years)",
];

export default function ProfilePage() {
  const {
    profiles,
    activeProfile,
    setActiveProfile,
    reloadProfiles,
    loading: profileLoading,
  } = useActiveProfile();

  const [allSkills, setAllSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [skillSearch, setSkillSearch] = useState("");
  const [skillCatFilter, setSkillCatFilter] = useState("");

  // Form state
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [fullName, setFullName] = useState("");
  const [education, setEducation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Student / Fresher");
  const [targetCategory, setTargetCategory] = useState("Data Science");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [skillBusyId, setSkillBusyId] = useState(null);

  useEffect(() => {
    Promise.all([fetchAllSkills(), fetchJobCategories()])
      .then(([skillsData, catsData]) => {
        setAllSkills(skillsData || []);
        setCategories(catsData || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeProfile && !isCreatingNew) {
      setFullName(activeProfile.full_name || "");
      setEducation(activeProfile.education || "");
      setExperienceLevel(activeProfile.experience_level || "Student / Fresher");
      setTargetCategory(activeProfile.target_category || "Data Science");
    } else if (!activeProfile) {
      setIsCreatingNew(true);
    }
  }, [activeProfile, isCreatingNew]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload = {
        full_name: fullName.trim(),
        education: education.trim() || null,
        experience_level: experienceLevel || null,
        target_category: targetCategory || null,
      };
      let saved;
      if (isCreatingNew || !activeProfile) {
        saved = await createProfile(payload);
        setIsCreatingNew(false);
        setStatusMsg({
          type: "success",
          text: `Profile created for ${saved.full_name}. Now add your technical skills below!`,
        });
      } else {
        saved = await updateProfile(activeProfile.id, payload);
        setStatusMsg({
          type: "success",
          text: "Profile details updated successfully.",
        });
      }
      await reloadProfiles(saved.id);
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err.response?.data?.detail || "Could not save profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStartNewProfile = () => {
    setIsCreatingNew(true);
    setFullName("");
    setEducation("");
    setExperienceLevel("Student / Fresher");
    setTargetCategory("Data Science");
    setStatusMsg(null);
  };

  const profileSkillIds = useMemo(
    () => new Set((activeProfile?.skills || []).map((s) => s.id)),
    [activeProfile]
  );

  const handleToggleSkill = async (skill) => {
    if (!activeProfile) return;
    setSkillBusyId(skill.id);
    try {
      let updated;
      if (profileSkillIds.has(skill.id)) {
        updated = await removeSkillFromProfile(activeProfile.id, skill.id);
      } else {
        updated = await addSkillsToProfile(activeProfile.id, [skill.id]);
      }
      setActiveProfile(updated);
      await reloadProfiles(updated.id);
    } catch {
      // ignore
    } finally {
      setSkillBusyId(null);
    }
  };

  const skillCategories = useMemo(() => {
    const cats = new Set(allSkills.map((s) => s.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [allSkills]);

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return allSkills.filter((s) => {
      if (skillCatFilter && s.category !== skillCatFilter) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allSkills, skillSearch, skillCatFilter]);

  return (
    <div>
      <PageHeader
        title="My Profile"
        description="Build your candidate skill profile to calculate transparent job matches and identify missing market skills."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {profiles.length > 0 && (
              <select
                value={isCreatingNew ? "new" : activeProfile?.id || ""}
                onChange={(e) => {
                  if (e.target.value === "new") {
                    handleStartNewProfile();
                  } else {
                    const chosen = profiles.find(
                      (p) => p.id === Number(e.target.value)
                    );
                    if (chosen) {
                      setIsCreatingNew(false);
                      setActiveProfile(chosen);
                    }
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} ({p.skills.length} skills)
                  </option>
                ))}
                <option value="new">+ Create New Profile</option>
              </select>
            )}
            <button
              type="button"
              onClick={handleStartNewProfile}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              New Profile
            </button>
          </div>
        }
      />

      {statusMsg && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            statusMsg.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Profile Details Form */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              {isCreatingNew || !activeProfile
                ? "Create Candidate Profile"
                : "Edit Profile Details"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Simple manual profile — no CV upload or parsing required.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Education
                </label>
                <input
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="e.g. BS Computer Science (7th Semester)"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Experience Level
                </label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Target Job Category
                </label>
                <select
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {(categories.length > 0
                    ? categories
                    : [
                        "Data Science",
                        "Data Analytics",
                        "Machine Learning",
                        "Artificial Intelligence",
                        "Software Development",
                        "Backend Development",
                        "Frontend Development",
                        "Full Stack Development",
                        "DevOps and Cloud",
                      ]
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={saving || !fullName.trim()}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : isCreatingNew || !activeProfile
                  ? "Create Profile"
                  : "Save Changes"}
              </button>
            </form>

            {activeProfile && !isCreatingNew && (
              <div className="mt-6 flex flex-col gap-2 border-t border-slate-100 pt-5 sm:flex-row">
                <Link
                  to="/matches"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Target className="h-3.5 w-3.5" />
                  View Job Matches
                </Link>
                <Link
                  to="/skill-gap"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  Analyze Skill Gaps
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right: Technical Skills Manager */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  My Technical Skills ({activeProfile?.skills?.length || 0})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Click skills below to add or remove them from your profile.
                </p>
              </div>
            </div>

            {!activeProfile || isCreatingNew ? (
              <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
                {profileLoading
                  ? "Loading profile..."
                  : "Create and save your profile on the left first to start adding technical skills."}
              </div>
            ) : (
              <>
                {/* Selected Skills Pills */}
                <div className="mt-4 min-h-[56px] rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {activeProfile.skills.length === 0 ? (
                    <p className="text-xs italic text-slate-500">
                      No skills added yet. Select your skills from the catalog
                      below.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activeProfile.skills.map((skill) => (
                        <span
                          key={skill.id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white shadow-sm"
                        >
                          {skill.name}
                          <button
                            type="button"
                            disabled={skillBusyId === skill.id}
                            onClick={() => handleToggleSkill(skill)}
                            className="rounded-full p-0.5 hover:bg-blue-700"
                            aria-label={`Remove ${skill.name}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Search & Category Filter for Skill Picker */}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      placeholder="Search standardized skills (e.g. Python, SQL, React, Docker)..."
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={skillCatFilter}
                    onChange={(e) => setSkillCatFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    <option value="">All Skill Groups</option>
                    {skillCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Clickable Skill Catalog */}
                <div className="mt-4 max-h-80 overflow-y-auto pr-1">
                  <div className="flex flex-wrap gap-2">
                    {filteredSkills.map((skill) => {
                      const selected = profileSkillIds.has(skill.id);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          disabled={skillBusyId === skill.id}
                          onClick={() => handleToggleSkill(skill)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            selected
                              ? "border-blue-600 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50"
                          }`}
                        >
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-blue-600" />
                          ) : (
                            <Plus className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          {skill.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
