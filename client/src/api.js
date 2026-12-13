export class ApiError extends Error {
  constructor(message, { details = [], status = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.details = details;
    this.status = status;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(path, {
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
}
