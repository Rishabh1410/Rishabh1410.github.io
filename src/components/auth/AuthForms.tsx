import { useState, useEffect } from "react";
import { authService } from "@/services/authService";
import { showToast } from "@/lib/toast";
import { SecuritySchemas, rateLimit, SecurityLogger } from "@/lib/security";

export type AuthMode = "signin" | "signup" | "forgot" | "reset";

interface AuthFormsProps {
  initialMode?: AuthMode;
  onSuccess?: () => void;
}

export function AuthForms({ initialMode = "signin", onSuccess }: AuthFormsProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Auto-detect recovery / reset password callback
  useEffect(() => {
    const checkRecovery = () => {
      const isRecoverySearch = window.location.search.includes("type=recovery");
      const isRecoveryHash =
        window.location.hash.includes("type=recovery") ||
        window.location.hash.includes("access_token=");
      if (isRecoverySearch || isRecoveryHash) {
        setMode("reset");
        try {
          window.history.replaceState(null, "", window.location.pathname);
        } catch (e) {
          console.warn("Could not clean URL query parameters", e);
        }
      }
    };

    checkRecovery();
    window.addEventListener("hashchange", checkRecovery);
    return () => window.removeEventListener("hashchange", checkRecovery);
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    const limitCheck = rateLimit(`login-${email || "ip"}`, 5, 60000);
    if (!limitCheck.allowed) {
      showToast.error(
        "Rate Limit Exceeded",
        `Too many sign in attempts. Please wait ${Math.ceil((limitCheck.resetTime - Date.now()) / 1000)} seconds.`,
      );
      SecurityLogger.logSecurityEvent(
        "RATE_LIMIT_BLOCKED",
        `Login rate limit exceeded for: ${email}`,
        "WARNING",
      );
      return;
    }

    const validationResult = SecuritySchemas.login.safeParse({ email, password });
    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]?.message || "Input verification failed.";
      showToast.error("Form Validation Error", firstError);
      return;
    }

    setFormSubmitting(true);
    try {
      const result = await authService.login(email, password);
      if (result) {
        SecurityLogger.logSecurityEvent(
          "USER_AUTHENTICATION_SUCCESS",
          `User successfully logged in: ${email}`,
          "INFO",
          result.id,
        );
        onSuccess?.();
      } else {
        SecurityLogger.logSecurityEvent(
          "USER_AUTHENTICATION_FAIL",
          `Invalid credentials provided for email: ${email}`,
          "WARNING",
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationResult = SecuritySchemas.register.safeParse({ email, password, fullName });
    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0]?.message || "Input verification failed.";
      showToast.error("Form Validation Error", firstError);
      return;
    }

    setFormSubmitting(true);
    try {
      const success = await authService.register(email, password, fullName);
      if (success) {
        SecurityLogger.logSecurityEvent(
          "USER_REGISTRATION_SUCCESS",
          `New user registered: ${email}`,
          "INFO",
        );
        setMode("signin");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    const emailCheck = SecuritySchemas.login.shape.email.safeParse(email);
    if (!emailCheck.success) {
      showToast.error("Invalid Email", "Please provide a valid email format.");
      return;
    }

    setFormSubmitting(true);
    try {
      await authService.requestPasswordReset(email);
      SecurityLogger.logSecurityEvent(
        "PASSWORD_RESET_REQUEST",
        `Password recovery link triggered for: ${email}`,
        "INFO",
      );
      setMode("signin");
    } catch (err) {
      console.error(err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      showToast.error("Password Mismatch", "Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      showToast.error("Weak Password", "Password must be at least 6 characters in length.");
      return;
    }

    setFormSubmitting(true);
    try {
      const success = await authService.resetPassword(password);
      if (success) {
        SecurityLogger.logSecurityEvent(
          "PASSWORD_RESET_SUCCESS",
          `Password reset confirmed for user session`,
          "INFO",
        );
        setMode("signin");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    SecurityLogger.logSecurityEvent(
      "OAUTH_INITIATION",
      "User initiated Google OAuth login flow",
      "INFO",
    );
    await authService.loginWithGoogle();
  };

  // Sign In Screen
  if (mode === "signin") {
    return (
      <div className="bg-charcoal p-10 lg:p-14 space-y-8 animate-fade-in">
        <div>
          <p className="eyebrow mb-6">Sign in</p>
          <h2 className="font-display text-4xl text-bone">Welcome to your account.</h2>
        </div>

        <form onSubmit={handleSignIn} className="space-y-6 max-w-md">
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@example.com"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                setEmail("admin@trulyroot.com");
                setPassword("Admin@Root2026!");
              }}
              className="text-[10px] tracking-widest text-emerald/80 hover:text-emerald uppercase transition-colors"
              title="Auto-fill admin demo credentials"
            >
              Use Admin Demo
            </button>
            <button
              type="button"
              onClick={() => setMode("forgot")}
              className="text-[10px] tracking-widest text-bone/45 hover:text-bone uppercase transition-colors"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={formSubmitting}
            className={`w-full mt-2 px-8 py-4 text-[11px] tracking-[0.24em] uppercase border transition-all duration-500 ${
              formSubmitting
                ? "bg-bone/10 text-bone/40 border-hairline cursor-not-allowed"
                : "bg-emerald border-emerald text-bone hover:bg-forest hover:border-forest"
            }`}
          >
            {formSubmitting ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        {/* Alternative Auth Actions */}
        <div className="border-t border-hairline pt-6 max-w-md space-y-4 text-center">
          <p className="text-[10px] tracking-wider text-bone/40 uppercase">Or continue with</p>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-4 text-[11px] tracking-[0.2em] uppercase border border-bone/20 hover:border-bone hover:bg-bone/5 text-bone flex items-center justify-center gap-3 transition-all duration-300"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1c-6.076 0-11 4.924-11 11s4.924 11 11 11c6.34 0 10.553-4.434 10.553-10.74 0-.724-.077-1.274-.173-1.685H12.24z" />
            </svg>
            Sign In with Google
          </button>

          <button
            type="button"
            onClick={() => setMode("signup")}
            className="text-[10px] tracking-widest text-bone/60 hover:text-bone uppercase underline block mx-auto pt-2"
          >
            Don't have an account? Sign Up
          </button>
        </div>
      </div>
    );
  }

  // Sign Up Screen
  if (mode === "signup") {
    return (
      <div className="bg-charcoal p-10 lg:p-14 space-y-8 animate-fade-in">
        <div>
          <p className="eyebrow mb-6">Create account</p>
          <h2 className="font-display text-4xl text-bone">Join our natural space.</h2>
        </div>

        <form onSubmit={handleSignUp} className="space-y-6 max-w-md">
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Full name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@example.com"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Min. 6 characters"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>

          <button
            type="submit"
            disabled={formSubmitting}
            className={`w-full mt-4 px-8 py-4 text-[11px] tracking-[0.24em] uppercase border transition-all duration-500 ${
              formSubmitting
                ? "bg-bone/10 text-bone/40 border-hairline cursor-not-allowed"
                : "bg-emerald border-emerald text-bone hover:bg-forest hover:border-forest"
            }`}
          >
            {formSubmitting ? "Creating account..." : "Register"}
          </button>
        </form>

        <div className="border-t border-hairline pt-6 max-w-md text-center">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className="text-[10px] tracking-widest text-bone/60 hover:text-bone uppercase underline block mx-auto"
          >
            Already have an account? Sign In
          </button>
        </div>
      </div>
    );
  }

  // Forgot Password Screen
  if (mode === "forgot") {
    return (
      <div className="bg-charcoal p-10 lg:p-14 space-y-8 animate-fade-in">
        <div>
          <p className="eyebrow mb-6">Recover password</p>
          <h2 className="font-display text-4xl text-bone">Trouble signing in?</h2>
          <p className="text-bone/55 text-xs tracking-wider mt-2">
            Enter your email below and we'll transmit password reset instructions.
          </p>
        </div>

        <form onSubmit={handleForgotPassword} className="space-y-6 max-w-md">
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@example.com"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>

          <button
            type="submit"
            disabled={formSubmitting}
            className={`w-full mt-4 px-8 py-4 text-[11px] tracking-[0.24em] uppercase border transition-all duration-500 ${
              formSubmitting
                ? "bg-bone/10 text-bone/40 border-hairline cursor-not-allowed"
                : "bg-emerald border-emerald text-bone hover:bg-forest hover:border-forest"
            }`}
          >
            {formSubmitting ? "Sending reset link..." : "Send Reset Link"}
          </button>
        </form>

        <div className="border-t border-hairline pt-6 max-w-md text-center">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className="text-[10px] tracking-widest text-bone/60 hover:text-bone uppercase underline block mx-auto"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  // Reset Password Screen
  if (mode === "reset") {
    return (
      <div className="bg-charcoal p-10 lg:p-14 space-y-8 animate-fade-in">
        <div>
          <p className="eyebrow mb-6">Reset Password</p>
          <h2 className="font-display text-4xl text-bone">Set a new password.</h2>
          <p className="text-bone/55 text-xs tracking-wider mt-2">
            Enter your new secure password details below.
          </p>
        </div>

        <form onSubmit={handleResetPassword} className="space-y-6 max-w-md">
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">New Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Min. 6 characters"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>
          <label className="block">
            <span className="eyebrow text-bone/55 block mb-2">Confirm New Password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Confirm new password"
              className="w-full bg-transparent border-b border-hairline focus:border-emerald outline-none py-3 text-bone transition-colors"
            />
          </label>

          <button
            type="submit"
            disabled={formSubmitting}
            className={`w-full mt-4 px-8 py-4 text-[11px] tracking-[0.24em] uppercase border transition-all duration-500 ${
              formSubmitting
                ? "bg-bone/10 text-bone/40 border-hairline cursor-not-allowed"
                : "bg-emerald border-emerald text-bone hover:bg-forest hover:border-forest"
            }`}
          >
            {formSubmitting ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        <div className="border-t border-hairline pt-6 max-w-md text-center">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className="text-[10px] tracking-widest text-bone/60 hover:text-bone uppercase underline block mx-auto"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return null;
}
