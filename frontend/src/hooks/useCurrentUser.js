import { useEffect, useState } from "react";
import api from "../services/api";

function useCurrentUser(token) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    if (!token) {
      setCurrentUser(null);
      return;
    }

    let cancelled = false;

    const loadCurrentUser = async () => {
      try {
        setLoadingProfile(true);

        const response = await api.get("/auth/me");

        if (!cancelled) {
          setCurrentUser(response.data.user);
        }
      } catch (error) {
        console.error(
          "Could not load current user:",
          error.response?.data?.message || error.message
        );
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    };

    loadCurrentUser();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return {
    currentUser,
    setCurrentUser,
    loadingProfile,
  };
}

export default useCurrentUser;
