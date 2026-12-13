export class ApiError extends Error {
  constructor(message, { details = [], status = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.details = details;
    this.status = status;
  }
}

export function createApiClient({ baseUrl = "", fetchImpl = fetch } = {}) {
  const apiUrl = baseUrl.replace(/\/$/, "");

  return async function apiRequest(path, { method = "GET", body } = {}) {
    const requestUrl = `${apiUrl}${path}`;
    let response;
    try {
      response = await fetchImpl(requestUrl, {
        method,
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("Cannot reach the Till server. Start the API and try again.");
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new ApiError("The server sent a response Till could not read.", {
          status: response.status,
        });
      }
    }

    if (!response.ok) {
      throw new ApiError(data?.error?.message || "The request failed.", {
        details: data?.error?.details || [],
        status: response.status,
      });
    }

    return data;
  };
}

const viteEnv = typeof import.meta.env === "object" ? import.meta.env : {};
export const api = createApiClient({ baseUrl: viteEnv.VITE_API_URL || "" });
