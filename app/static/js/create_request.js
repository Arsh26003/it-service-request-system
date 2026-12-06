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
  const assistantEnabled = document.querySelector("#assistant-enabled");
  const assistantActivity = document.querySelector("#assistant-activity");
  const assistantActivityText = document.querySelector("#assistant-activity-text");
  const assistantStatus = document.querySelector("#assistant-status");
  const assistantStatusText = document.querySelector("#assistant-status-text");
  const assistantNoSuggestions = document.querySelector("#assistant-no-suggestions");
  const assistantFeedback = document.querySelector("#assistant-feedback");
  const title = document.querySelector("#title");
  const description = document.querySelector("#description");
  const fields = {
    title,
    description,
    category: form.elements.category,
    priority: form.elements.priority,
  };
  const assistantNotes = {
    category: document.querySelector("#category-auto-note"),
    priority: document.querySelector("#priority-auto-note"),
  };
  const assistantAbstentions = {
    category: document.querySelector("#category-no-suggestion"),
    priority: document.querySelector("#priority-no-suggestion"),
  };
  const assistantExplanations = {
    category: document.querySelector("#category-auto-explanation"),
    priority: document.querySelector("#priority-auto-explanation"),
  };
  const automaticallySuggested = { category: null, priority: null };
  const manuallyEdited = { category: false, priority: false };
  const inFlightInputs = new Set();
  let debounceTimer;
  let detailsVersion = 0;
  let analysisSequence = 0;
  let lastAttemptedKey = null;
  let lastFailedKey = null;
  let lastSuccessfulAnalysis = null;
  let observedInputKey;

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

  function getAssistantInput() {
    return {
      title: title.value.trim(),
      description: description.value.trim(),
    };
  }

  function getAssistantInputKey(input) {
    return JSON.stringify([input.title, input.description]);
  }

  function hasMeaningfulAssistantInput(input) {
    return Boolean(input.title) && Array.from(input.description).length >= 30;
  }

  function setFieldDescription(fieldName, elementId, include) {
    const field = fields[fieldName];
    const descriptionIds = new Set((field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
    if (include) descriptionIds.add(elementId);
    else descriptionIds.delete(elementId);
    field.setAttribute("aria-describedby", [...descriptionIds].join(" "));
  }

  function setFieldAbstention(fieldName, show) {
    assistantAbstentions[fieldName].classList.toggle("d-none", !show);
    setFieldDescription(fieldName, `${fieldName}-no-suggestion`, show);
  }

  function clearAutomaticSuggestion(fieldName) {
    const suggestedValue = automaticallySuggested[fieldName];
    if (
      suggestedValue
      && !manuallyEdited[fieldName]
      && fields[fieldName].value === suggestedValue
    ) {
      fields[fieldName].value = "";
    }
    automaticallySuggested[fieldName] = null;
    fields[fieldName].classList.remove("assistant-suggested");
    assistantNotes[fieldName].classList.add("d-none");
    setFieldAbstention(fieldName, false);
    assistantExplanations[fieldName].textContent = "";
    setFieldDescription(fieldName, `${fieldName}-auto-note`, false);
  }

  function clearAutomaticSuggestions() {
    clearAutomaticSuggestion("category");
    clearAutomaticSuggestion("priority");
  }

  function applyAutomaticSuggestion(fieldName, value, explanation) {
    if (manuallyEdited[fieldName]) return;
    if (!value) {
      clearAutomaticSuggestion(fieldName);
      return;
    }
    if (fields[fieldName].value && fields[fieldName].value !== automaticallySuggested[fieldName]) {
      return;
    }

    fields[fieldName].value = value;
    automaticallySuggested[fieldName] = value;
    fields[fieldName].classList.add("assistant-suggested");
    assistantExplanations[fieldName].textContent = explanation;
    assistantNotes[fieldName].classList.remove("d-none");
    setFieldDescription(fieldName, `${fieldName}-auto-note`, true);
    clearFieldError(fieldName);
  }

  function displaySuggestions(suggestions) {
    const categorySuggested = Boolean(suggestions.suggested_category);
    const prioritySuggested = Boolean(suggestions.suggested_priority);
    applyAutomaticSuggestion(
      "category",
      suggestions.suggested_category,
      suggestions.category_explanation,
    );
    applyAutomaticSuggestion(
      "priority",
      suggestions.suggested_priority,
      suggestions.priority_explanation,
    );

    if (categorySuggested || prioritySuggested) {
      assistantNoSuggestions.classList.add("d-none");
      assistantStatusText.textContent = "Automatic suggestions are ready for review.";
      setFieldAbstention("category", !categorySuggested && !manuallyEdited.category);
      setFieldAbstention("priority", !prioritySuggested && !manuallyEdited.priority);
    } else {
      assistantNoSuggestions.classList.remove("d-none");
      assistantStatusText.textContent = "No reliable automatic suggestions are available. Choose the fields manually.";
      setFieldAbstention("category", false);
      setFieldAbstention("priority", false);
    }
  }

  async function analyzeCurrentInput(requestedVersion) {
    const input = getAssistantInput();
    const inputKey = getAssistantInputKey(input);
    if (
      requestedVersion !== detailsVersion
      || !assistantEnabled.checked
      || !hasMeaningfulAssistantInput(input)
    ) {
      return;
    }

    if (lastSuccessfulAnalysis && lastSuccessfulAnalysis.key === inputKey) {
      displaySuggestions(lastSuccessfulAnalysis.suggestions);
      return;
    }
    if (inFlightInputs.has(inputKey)) return;
    if (lastAttemptedKey === inputKey) {
      if (lastFailedKey === inputKey) {
        assistantNoSuggestions.textContent = "Automatic suggestions are unavailable for these details. You can choose both fields manually.";
        assistantNoSuggestions.classList.remove("d-none");
        assistantStatusText.textContent = "Automatic suggestions are unavailable. Choose the fields manually.";
      }
      return;
    }

    lastAttemptedKey = inputKey;
    inFlightInputs.add(inputKey);
    const requestSequence = ++analysisSequence;
    assistantFeedback.classList.add("d-none");
    assistantNoSuggestions.classList.add("d-none");
    assistantActivity.classList.remove("d-none");
    assistantActivityText.textContent = "Checking your request…";
    assistantStatusText.textContent = "Checking your request for automatic suggestions.";
    assistantStatus.setAttribute("aria-busy", "true");

    try {
      const suggestions = await CampusAPI.jsonMutation("/api/requests/suggest", "POST", input);
      if (
        requestedVersion !== detailsVersion
        || inputKey !== getAssistantInputKey(getAssistantInput())
      ) {
        return;
      }
      lastAttemptedKey = inputKey;
      lastFailedKey = null;
      lastSuccessfulAnalysis = { key: inputKey, suggestions };
      if (assistantEnabled.checked) displaySuggestions(suggestions);
    } catch (error) {
      if (
        requestedVersion !== detailsVersion
        || inputKey !== getAssistantInputKey(getAssistantInput())
      ) {
        return;
      }
      lastAttemptedKey = inputKey;
      lastFailedKey = inputKey;
      if (assistantEnabled.checked) {
        CampusAPI.showFeedback(
          assistantFeedback,
          error.messages || ["Automatic suggestions are unavailable. You can continue filling out the form."],
        );
        assistantStatusText.textContent = "";
      }
    } finally {
      inFlightInputs.delete(inputKey);
      if (
        requestedVersion !== detailsVersion
        && assistantEnabled.checked
        && inputKey === getAssistantInputKey(getAssistantInput())
        && lastAttemptedKey !== inputKey
      ) {
        scheduleAssistantAnalysis();
      }
      if (requestSequence === analysisSequence) {
        assistantActivity.classList.add("d-none");
        assistantStatus.removeAttribute("aria-busy");
      }
    }
  }

  function scheduleAssistantAnalysis() {
    clearTimeout(debounceTimer);
    if (!assistantEnabled.checked) return;

    const input = getAssistantInput();
    if (!hasMeaningfulAssistantInput(input)) return;
    const requestedVersion = detailsVersion;
    debounceTimer = setTimeout(() => analyzeCurrentInput(requestedVersion), 1000);
  }

  function handleRequestTextInput() {
    const input = getAssistantInput();
    const inputKey = getAssistantInputKey(input);
    if (inputKey === observedInputKey) return;

    observedInputKey = inputKey;
    detailsVersion += 1;
    analysisSequence += 1;
    clearTimeout(debounceTimer);
    assistantActivity.classList.add("d-none");
    assistantStatus.removeAttribute("aria-busy");
    assistantFeedback.classList.add("d-none");
    assistantNoSuggestions.classList.add("d-none");
    assistantNoSuggestions.textContent = "No reliable suggestions are available for these details. You can choose the category and priority yourself.";
    assistantStatusText.textContent = "";
    clearAutomaticSuggestions();

    if (lastAttemptedKey !== inputKey) lastAttemptedKey = null;
    if (lastFailedKey !== inputKey) lastFailedKey = null;
    if (!lastSuccessfulAnalysis || lastSuccessfulAnalysis.key !== inputKey) {
      lastSuccessfulAnalysis = null;
    }
    scheduleAssistantAnalysis();
  }

  function handleManualSelection(fieldName) {
    manuallyEdited[fieldName] = true;
    automaticallySuggested[fieldName] = null;
    fields[fieldName].classList.remove("assistant-suggested");
    assistantNotes[fieldName].classList.add("d-none");
    setFieldAbstention(fieldName, false);
    assistantExplanations[fieldName].textContent = "";
    setFieldDescription(fieldName, `${fieldName}-auto-note`, false);
    clearFieldError(fieldName);
  }

  assistantEnabled.addEventListener("change", () => {
    clearTimeout(debounceTimer);
    assistantFeedback.classList.add("d-none");
    assistantNoSuggestions.classList.add("d-none");
    if (!assistantEnabled.checked) {
      analysisSequence += 1;
      assistantActivity.classList.add("d-none");
      assistantStatus.removeAttribute("aria-busy");
      clearAutomaticSuggestions();
      assistantStatusText.textContent = "";
      return;
    }
    assistantStatusText.textContent = "";
    scheduleAssistantAnalysis();
  });

  function resetAssistant() {
    detailsVersion += 1;
    analysisSequence += 1;
    clearTimeout(debounceTimer);
    assistantActivity.classList.add("d-none");
    assistantStatus.removeAttribute("aria-busy");
    assistantFeedback.classList.add("d-none");
    assistantNoSuggestions.classList.add("d-none");
    assistantNoSuggestions.textContent = "No reliable suggestions are available for these details. You can choose the category and priority yourself.";
    assistantStatusText.textContent = "";
    clearAutomaticSuggestions();
    manuallyEdited.category = false;
    manuallyEdited.priority = false;
    lastAttemptedKey = null;
    lastFailedKey = null;
    lastSuccessfulAnalysis = null;
    observedInputKey = getAssistantInputKey(getAssistantInput());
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
    handleRequestTextInput();
    if (title.value.trim()) clearFieldError("title");
  });
  description.addEventListener("input", () => {
    document.querySelector("#description-count").textContent = description.value.length;
    handleRequestTextInput();
    if (description.value.trim()) clearFieldError("description");
  });
  observedInputKey = getAssistantInputKey(getAssistantInput());
  form.elements.category.addEventListener("change", () => handleManualSelection("category"));
  form.elements.priority.addEventListener("change", () => handleManualSelection("priority"));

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
      resetAssistant();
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
