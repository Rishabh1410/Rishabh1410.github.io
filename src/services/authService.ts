import { authRepository } from "@/repositories/authRepository";
import { UserProfile } from "@/types";
import { showToast } from "@/lib/toast";
import { handleError } from "@/lib/exceptions";

export const authService = {
  async register(email: string, password: string, fullName?: string): Promise<UserProfile | null> {
    const toastId = showToast.loading(
      "Creating your account...",
      "Setting up your natural crafted space",
    );
    try {
      const user = await authRepository.signUp(email, password, fullName);
      showToast.dismiss(toastId);
      showToast.success("Welcome to Root!", "Account created successfully.");
      return user;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Registration failed. Please check your details and try again.");
      return null;
    }
  },

  async login(email: string, password: string): Promise<UserProfile | null> {
    const toastId = showToast.loading("Signing in...", "Returning to Root");
    try {
      const user = await authRepository.signIn(email, password);
      showToast.dismiss(toastId);
      showToast.success("Welcome back!", `Signed in as ${user.email}`);
      return user;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to sign in. Please check your credentials.");
      return null;
    }
  },

  async loginWithGoogle(): Promise<{ ok: boolean; url?: string | null }> {
    const toastId = showToast.loading("Connecting to Google...", "Redirecting to Google sign-in");
    try {
      const url = await authRepository.signInWithGoogle();
      showToast.dismiss(toastId);
      return { ok: true, url };
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Google sign-in failed.");
      return { ok: false };
    }
  },

  async forgotPassword(email: string): Promise<boolean> {
    const toastId = showToast.loading("Sending recovery email...", "Please wait");
    try {
      await authRepository.forgotPassword(email);
      showToast.dismiss(toastId);
      showToast.success("Reset link sent!", `Check ${email} for instructions.`);
      return true;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to send reset link.");
      return false;
    }
  },

  async resetPassword(password: string): Promise<boolean> {
    const toastId = showToast.loading("Updating your password...", "Please wait");
    try {
      await authRepository.resetPassword(password);
      showToast.dismiss(toastId);
      showToast.success("Success", "Your password has been updated.");
      return true;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to update your password.");
      return false;
    }
  },

  async logout(): Promise<boolean> {
    const toastId = showToast.loading("Signing out...");
    try {
      await authRepository.signOut();
      showToast.dismiss(toastId);
      showToast.success("Signed out", "You have successfully logged out of your session.");
      return true;
    } catch (error) {
      showToast.dismiss(toastId);
      handleError(error, "Failed to sign out.");
      return false;
    }
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      return await authRepository.getCurrentUser();
    } catch (error) {
      console.warn("[Auth Service] Failed to obtain session:", error);
      return null;
    }
  },

  subscribeToAuth(callback: (user: UserProfile | null) => void): () => void {
    return authRepository.onSessionChange(callback);
  },
};

export default authService;
