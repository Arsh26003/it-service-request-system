document.addEventListener("DOMContentLoaded", async () => {
  const user = await CampusAPI.requireAuth();
  if (!user) return;
  if (user.role !== "Requester") {
    window.location.replace("/dashboard");
    return;
  }

  const form = document.querySelector("#create-request-form");
  const feedback = document.querySelector("#create-feedback");
  const success = document.querySelector("#create-success");
  const submit = document.querySelector("#create-submit");
  const submitLabel = submit.querySelector(".create-button-label");
  const submitSpinner = submit.querySelector(".button-spinner");
  const title = document.querySelector("#title");
  const description = document.querySelector("#description");
  const fields = {
    title,
    description,
    category: form.elements.category,
    priority: form.elements.priority,
  };

  function clearFieldError(fieldName) {
    const field = fields[fieldName];
    if (!field) return;
    field.classList.remove("is-invalid");
    field.removeAttribute("aria-invalid");
    document.querySelector(`#${fieldName}-error`).textContent = "";
  }

  function showFieldError(fieldName, message) {
    const field = fields[fieldName];
    if (!field) return;
    field.classList.add("is-invalid");
    field.setAttribute("aria-invalid", "true");
    document.querySelector(`#${fieldName}-error`).textContent = message;
  }

  function clearFieldErrors() {
    Object.keys(fields).forEach(clearFieldError);
  }

  function applyServerErrors(messages) {
    const remaining = [];
    messages.forEach((message) => {
      const match = /^(title|description|category|priority):\s*(.*)$/i.exec(message);
      if (match) showFieldError(match[1].toLowerCase(), match[2]);
      else remaining.push(message);
    });
    if (remaining.length) CampusAPI.showFeedback(feedback, remaining);
  }

  title.addEventListener("input", () => {
    document.querySelector("#title-count").textContent = title.value.length;
    if (title.value.trim()) clearFieldError("title");
  });
  description.addEventListener("input", () => {
    document.querySelector("#description-count").textContent = description.value.length;
    if (description.value.trim()) clearFieldError("description");
  });
  form.elements.category.addEventListener("change", () => clearFieldError("category"));
  form.elements.priority.addEventListener("change", () => clearFieldError("priority"));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.className = "alert d-none";
    success.className = "alert alert-success d-none";
    clearFieldErrors();

    const payload = {
      title: title.value.trim(),
      description: description.value.trim(),
      category: form.elements.category.value,
      priority: form.elements.priority.value,
    };

    const errors = {};
    if (!payload.title) errors.title = "Title is required.";
    else if (payload.title.length > 200) errors.title = "Title must be 200 characters or fewer.";
    if (!payload.description) errors.description = "Description is required.";
    else if (payload.description.length > 5000) errors.description = "Description must be 5,000 characters or fewer.";
    if (!payload.category) errors.category = "Category is required.";
    if (!payload.priority) errors.priority = "Priority is required.";
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([fieldName, message]) => showFieldError(fieldName, message));
      fields[Object.keys(errors)[0]].focus();
      return;
    }

    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    submitLabel.textContent = "Submitting...";
    submitSpinner.classList.remove("d-none");
    try {
      const created = await CampusAPI.jsonMutation("/api/requests", "POST", payload);
      success.replaceChildren();
      const text = document.createTextNode(`Request ${created.request_number} was created successfully. `);
      success.appendChild(text);
      const detailLink = document.createElement("a");
      detailLink.href = `/requests/${created.id}`;
      detailLink.className = "alert-link";
      detailLink.textContent = "View request";
      success.appendChild(detailLink);
      success.className = "alert alert-success";
      form.reset();
      document.querySelector("#title-count").textContent = "0";
      document.querySelector("#description-count").textContent = "0";
    } catch (error) {
      applyServerErrors(error.messages || ["Unable to create the request."]);
    } finally {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
      submitLabel.textContent = "Submit request";
      submitSpinner.classList.add("d-none");
    }
  });
});
