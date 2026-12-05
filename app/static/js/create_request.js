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
  const title = document.querySelector("#title");
  const description = document.querySelector("#description");

  title.addEventListener("input", () => {
    document.querySelector("#title-count").textContent = title.value.length;
  });
  description.addEventListener("input", () => {
    document.querySelector("#description-count").textContent = description.value.length;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.className = "alert d-none";
    success.className = "alert alert-success d-none";

    const payload = {
      title: title.value.trim(),
      description: description.value.trim(),
      category: form.elements.category.value,
      priority: form.elements.priority.value,
    };

    const errors = [];
    if (!payload.title) errors.push("Title is required.");
    else if (payload.title.length > 200) errors.push("Title must be 200 characters or fewer.");
    if (!payload.description) errors.push("Description is required.");
    else if (payload.description.length > 5000) errors.push("Description must be 5,000 characters or fewer.");
    if (!payload.category) errors.push("Category is required.");
    if (!payload.priority) errors.push("Priority is required.");
    if (errors.length) {
      CampusAPI.showFeedback(feedback, errors);
      return;
    }

    submit.disabled = true;
    submit.textContent = "Submitting...";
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
      CampusAPI.showFeedback(feedback, error.messages || ["Unable to create the request."]);
    } finally {
      submit.disabled = false;
      submit.textContent = "Submit request";
    }
  });
});
