import { useCallback, useEffect, useState } from "react";
import { fetchProfiles } from "../services/api";

const STORAGE_KEY = "skillmatch_active_profile_id";

export default function useActiveProfile() {
  const [profiles, setProfiles] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const selectProfile = useCallback((profile) => {
    setActiveProfile(profile);
    if (profile?.id) {
      localStorage.setItem(STORAGE_KEY, String(profile.id));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const reloadProfiles = useCallback(
    async (preferredId = null) => {
      setLoading(true);
      setError(null);
      try {
        const list = await fetchProfiles();
        setProfiles(list);
        if (list.length === 0) {
          setActiveProfile(null);
          localStorage.removeItem(STORAGE_KEY);
          return null;
        }
        const savedId = preferredId || Number(localStorage.getItem(STORAGE_KEY));
        const found = list.find((p) => p.id === savedId) || list[0];
        selectProfile(found);
        return found;
      } catch (err) {
        setError(
          err.response?.data?.detail || "Failed to load candidate profiles."
        );
        return null;
      } finally {
        setLoading(false);
      }
    },
    [selectProfile]
  );

  useEffect(() => {
    reloadProfiles();
  }, [reloadProfiles]);

  return {
    profiles,
    activeProfile,
    setActiveProfile: selectProfile,
    reloadProfiles,
    loading,
    error,
  };
}
