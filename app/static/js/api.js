window.CampusAPI = (() => {
  let csrfToken = null;
  let currentUser = null;

  async function readResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return await response.json();
    }
    return null;
  }

  function validationMessages(payload) {
    if (!payload) return [];
    if (Array.isArray(payload.detail)) {
      return payload.detail.map((item) => {
        const location = Array.isArray(item.loc) ? item.loc.filter((part) => part !== "body").join(".") : "";
        return location ? `${location}: ${item.msg || "Invalid value"}` : (item.msg || "Invalid value");
      });
    }
    if (typeof payload.detail === "string") return [payload.detail];
    if (typeof payload.message === "string") return [payload.message];
    return ["The request could not be completed."];
  }

  async function request(url, options = {}) {
    const config = {
      credentials: "same-origin",
      headers: { ...(options.headers || {}) },
      ...options,
    };

    if (config.method && config.method !== "GET") {
      if (config.method === "POST" || config.method === "PATCH") {
        // Login/logout use form fields; JSON state-changing calls use a header.
      }
    }

    let response;
    try {
      response = await fetch(url, config);
    } catch (error) {
      throw { status: 0, messages: ["Network error. Check your connection and try again."] };
    }

    const payload = await readResponse(response);
    if (!response.ok) {
      throw {
        status: response.status,
        messages: validationMessages(payload),
        payload,
      };
    }
    return payload;
  }

  async function getCsrfToken(force = false) {
    if (csrfToken && !force) return csrfToken;
    const payload = await request("/csrf-token");
    csrfToken = payload.csrf_token;
    return csrfToken;
  }

  async function currentUserInfo(force = false) {
    if (currentUser && !force) return currentUser;
    try {
      currentUser = await request("/me");
      return currentUser;
    } catch (error) {
      currentUser = null;
      throw error;
    }
  }

  async function requireAuth() {
    try {
      await currentUserInfo(true);
      await getCsrfToken(true);
      return currentUser;
    } catch (error) {
      if (error.status === 401 || window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
      return null;
    }
  }

  async function login(email, password) {
    await getCsrfToken(true);
    const form = new URLSearchParams();
    form.set("email", email);
    form.set("password", password);
    form.set("csrf_token", csrfToken);

    await request("/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });

    await getCsrfToken(true);
    currentUser = await currentUserInfo(true);
    return currentUser;
  }

  async function logout() {
    await getCsrfToken(true);
    const form = new URLSearchParams();
    form.set("csrf_token", csrfToken);
    await request("/logout", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    csrfToken = null;
    currentUser = null;
  }

  async function jsonMutation(url, method, body) {
    const token = await getCsrfToken();
    const headers = {
      "X-CSRF-Token": token,
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    try {
      return await request(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (error) {
      if (error.status === 403) {
        await getCsrfToken(true).catch(() => {});
      }
      throw error;
    }
  }

  function formatTimestamp(value) {
    if (!value) return "Not available";
    const date = new Date(value.endsWith("Z") ? value : `${value}Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(date);
  }

  function showFeedback(element, messages, type = "danger") {
    element.className = `alert alert-${type}`;
    element.replaceChildren();
    if (Array.isArray(messages) && messages.length > 1) {
      const list = document.createElement("ul");
      list.className = "mb-0";
      messages.forEach((message) => {
        const item = document.createElement("li");
        item.textContent = message;
        list.appendChild(item);
      });
      element.appendChild(list);
    } else {
      element.textContent = Array.isArray(messages) ? (messages[0] || "An error occurred.") : messages;
    }
  }

  return {
    request,
    getCsrfToken,
    currentUser: currentUserInfo,
    requireAuth,
    login,
    logout,
    jsonMutation,
    formatTimestamp,
    showFeedback,
  };
})();
