import { useState, useEffect } from "react";
import { authService } from "@/services/authService";
import { UserProfile } from "@/types";

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = authService.subscribeToAuth((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return {
    user,
    loading,
    isAdmin: user?.role === "admin",
    isAuthenticated: !!user,
  };
}

export default useAuth;
