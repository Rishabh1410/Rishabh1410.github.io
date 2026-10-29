import { NetworkError } from "./exceptions";
import { getCsrfToken, sanitizeInput, SecurityLogger } from "./security";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

export const apiClient = {
  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { params, headers, ...customConfig } = options;

    // Construct search query if params exist
    let url = endpoint;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        searchParams.append(key, String(val));
      });
      const separator = endpoint.includes("?") ? "&" : "?";
      url = `${endpoint}${separator}${searchParams.toString()}`;
    }

    const defaultHeaders = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRF-Token": typeof window !== "undefined" ? getCsrfToken() : "",
      "X-Requested-With": "XMLHttpRequest",
    };

    // Sanitize request body if it contains string fields to defend against XSS
    let finalBody = options.body;
    if (options.body && typeof options.body === "string" && options.method !== "GET") {
      try {
        const parsed = JSON.parse(options.body);
        const sanitized = sanitizeInput(parsed);
        finalBody = JSON.stringify(sanitized);
      } catch {
        // Fallback to original body if non-JSON or parsing error
      }
    }

    const config: RequestInit = {
      method: options.method || "GET",
      headers: {
        ...defaultHeaders,
        ...headers,
      },
      body: finalBody,
      ...customConfig,
    };

    try {
      const response = await fetch(url, config);

      // Handle HTTP status failures
      if (!response.ok) {
        let errorBody: { message?: string } & Record<string, unknown> = {};
        try {
          errorBody = await response.json();
        } catch {
          errorBody = { message: await response.text() };
        }

        // Log authorization and authentication failures as security events
        if (response.status === 401 || response.status === 403) {
          SecurityLogger.logSecurityEvent(
            "AUTHORIZATION_FAILURE",
            `Unauthorized access blocked at path ${endpoint} (HTTP ${response.status})`,
            "WARNING",
          );
        }

        throw new NetworkError(
          errorBody.message || `Request failed with status code ${response.status}`,
          errorBody,
        );
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return {} as T;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof NetworkError) {
        throw error;
      }
      throw new NetworkError(
        error instanceof Error ? error.message : "Network request failed",
        error,
      );
    }
  },

  async get<T>(
    endpoint: string,
    options: Omit<RequestOptions, "method" | "body"> = {},
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  },

  async post<T>(
    endpoint: string,
    body: unknown,
    options: Omit<RequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  async put<T>(
    endpoint: string,
    body: unknown,
    options: Omit<RequestOptions, "method"> = {},
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  async delete<T>(
    endpoint: string,
    options: Omit<RequestOptions, "method" | "body"> = {},
  ): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "DELETE" });
  },
};

export default apiClient;
