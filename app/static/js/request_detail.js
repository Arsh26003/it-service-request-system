document.addEventListener("DOMContentLoaded", async () => {
  const user = await CampusAPI.requireAuth();
  if (!user) return;

  const requestId = Number(document.querySelector("#detail-request-id").textContent);
  const loading = document.querySelector("#detail-loading");
  const content = document.querySelector("#detail-content");
  const feedback = document.querySelector("#detail-feedback");
  const actionsCard = document.querySelector("#actions-card");
  const assignmentAction = document.querySelector("#assignment-action");
  const lifecycleActions = document.querySelector("#lifecycle-actions");
  const transitionForm = document.querySelector("#transition-form");
  const noteField = document.querySelector("#transition-note");
  const noteLabel = document.querySelector("#transition-note-label");
  const closeWrap = document.querySelector("#close-confirmation-wrap");
  const closeConfirmation = document.querySelector("#close-confirmation");
  const noteError = document.querySelector("#transition-note-error");
  const closeError = document.querySelector("#close-confirmation-error");
  const transitionSubmit = document.querySelector("#transition-submit");
  let pendingTransition = null;

  function badgeClass(prefix, value) {
    return `badge ${prefix}-${value.toLowerCase().replaceAll(" ", "-")}`;
  }

  function clearTransition() {
    pendingTransition = null;
    transitionForm.className = "mt-3 d-none";
    noteField.value = "";
    noteField.classList.remove("is-invalid");
    noteError.textContent = "";
    noteError.classList.remove("d-block");
    closeConfirmation.checked = false;
    closeConfirmation.classList.remove("is-invalid");
    closeError.textContent = "";
    closeError.classList.remove("d-block");
    document.querySelector("#transition-note-count").textContent = "0";
  }

  function requiredNoteMessage() {
    if (pendingTransition?.targetState === "Resolved") return "Resolution notes are required.";
    if (pendingTransition?.targetState === "On Hold") return "A hold reason is required.";
    if (pendingTransition?.targetState === "In Progress" && pendingTransition.label === "Reopen request") {
      return "A reopen reason is required.";
    }
    return "A transition note is required.";
  }

  function clearNoteError() {
    noteField.classList.remove("is-invalid");
    noteError.textContent = "";
    noteError.classList.remove("d-block");
  }

  function showNoteError(message) {
    noteField.classList.add("is-invalid");
    noteError.textContent = message;
    noteError.classList.add("d-block");
  }

  function clearCloseError() {
    closeConfirmation.classList.remove("is-invalid");
    closeError.textContent = "";
    closeError.classList.remove("d-block");
  }

  function showCloseError(message) {
    closeConfirmation.classList.add("is-invalid");
    closeError.textContent = message;
    closeError.classList.add("d-block");
  }

  function openTransition(targetState, label, noteRequired, noteLabelText) {
    pendingTransition = { targetState, label, noteRequired };
    transitionForm.className = "mt-3";
    clearNoteError();
    clearCloseError();
    feedback.className = "alert d-none";
    closeWrap.classList.toggle("d-none", targetState !== "Closed");
    const needsNote = noteRequired && targetState !== "Closed";
    noteField.required = needsNote;
    noteField.disabled = false;
    noteLabel.textContent = needsNote ? `${noteLabelText} (required)` : "Note (optional)";
    if (targetState === "Closed") {
      noteField.value = "";
      noteField.disabled = true;
    }
    transitionSubmit.textContent = label;
    transitionSubmit.disabled = false;
  }

  function addActionButton(label, targetState, noteRequired = false, noteLabelText = "Note") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-outline-primary";
    button.textContent = label;
    button.addEventListener("click", () => openTransition(targetState, label, noteRequired, noteLabelText));
    lifecycleActions.appendChild(button);
  }

  function renderActions(request) {
    assignmentAction.replaceChildren();
    lifecycleActions.replaceChildren();
    assignmentAction.className = "mb-3 d-none";
    clearTransition();

    let hasActions = false;
    if (user.role === "Agent" && request.assigned_agent_id === user.id) {
      const assigned = document.createElement("p");
      assigned.className = "text-secondary mb-0";
      assigned.textContent = "This request is assigned to you.";
      assignmentAction.appendChild(assigned);
      assignmentAction.className = "mb-3";
    }
    if (user.role === "Agent" && request.assigned_agent_id === null && request.state !== "Closed") {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-primary";
      button.textContent = "Assign to me";
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          await CampusAPI.jsonMutation(`/api/requests/${requestId}/assign`, "PATCH");
          feedback.className = "alert d-none";
          await loadDetail();
        } catch (error) {
          CampusAPI.showFeedback(feedback, error.messages || ["Unable to assign this request."]);
        }
      });
      assignmentAction.appendChild(button);
      assignmentAction.className = "mb-3";
      hasActions = true;
    }

    if (user.role === "Agent") {
      if (request.state === "New") addActionButton("Start work", "In Progress");
      if (request.state === "In Progress") {
        addActionButton("Put on hold", "On Hold", true, "Hold reason");
        addActionButton("Resolve", "Resolved", true, "Resolution notes");
      }
      if (request.state === "On Hold") addActionButton("Resume work", "In Progress");
      if (request.state === "Resolved") addActionButton("Close request", "Closed");
    }

    if (user.role === "Requester" && request.requester_id === user.id && request.state === "Resolved") {
      addActionButton("Close request", "Closed");
      addActionButton("Reopen request", "In Progress", true, "Reopen reason");
    }

    if (lifecycleActions.children.length) hasActions = true;
    actionsCard.className = hasActions ? "card mb-4" : "card mb-4 d-none";
  }

  async function renderHistory() {
    const timeline = document.querySelector("#history-timeline");
    const empty = document.querySelector("#history-empty");
    timeline.replaceChildren();
    try {
      const history = await CampusAPI.request(`/api/requests/${requestId}/history`);
      if (!history.length) {
        empty.classList.remove("d-none");
        return;
      }
      empty.classList.add("d-none");
      history.forEach((entry) => {
        const item = document.createElement("li");
        item.className = "timeline-item";
        const title = document.createElement("div");
        title.className = "fw-semibold";
        title.textContent = `${entry.previous_state} → ${entry.new_state}`;
        const meta = document.createElement("div");
        meta.className = "text-secondary small";
        meta.textContent = `${entry.changed_by?.name || "Unknown"} · ${CampusAPI.formatTimestamp(entry.created_at)}`;
        item.appendChild(title);
        item.appendChild(meta);
        if (entry.note) {
          const note = document.createElement("p");
          note.className = "mb-0 mt-2";
          note.textContent = entry.note;
          item.appendChild(note);
        }
        timeline.appendChild(item);
      });
    } catch (error) {
      empty.classList.remove("d-none");
      empty.textContent = error.messages?.join(" ") || "Unable to load state history.";
    }
  }

  async function loadDetail() {
    loading.classList.remove("d-none");
    content.classList.add("d-none");
    feedback.className = "alert d-none";
    try {
      const request = await CampusAPI.request(`/api/requests/${requestId}`);
      document.querySelector("#detail-number").textContent = request.request_number;
      document.querySelector("#detail-title").textContent = request.title;
      document.querySelector("#detail-description").textContent = request.description;
      document.querySelector("#detail-category").textContent = request.category;
      document.querySelector("#detail-requester").textContent = request.requester.name;
      document.querySelector("#detail-agent").textContent = request.assigned_agent?.name || "Unassigned";
      document.querySelector("#detail-created").textContent = CampusAPI.formatTimestamp(request.created_at);
      document.querySelector("#detail-updated").textContent = CampusAPI.formatTimestamp(request.updated_at);

      const stateBadge = document.querySelector("#detail-state");
      stateBadge.textContent = request.state;
      stateBadge.className = badgeClass("state-badge", request.state);
      const priorityBadge = document.querySelector("#detail-priority");
      priorityBadge.textContent = request.priority;
      priorityBadge.className = badgeClass("priority-badge", request.priority);

      content.classList.remove("d-none");
      renderActions(request);
      await renderHistory();
    } catch (error) {
      if (error.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (error.status === 403) CampusAPI.showFeedback(feedback, ["You are not authorized to view this request."], "warning");
      else if (error.status === 404) CampusAPI.showFeedback(feedback, ["The requested service request was not found."], "warning");
      else CampusAPI.showFeedback(feedback, error.messages || ["Unable to load this request."]);
    } finally {
      loading.classList.add("d-none");
    }
  }

  noteField.addEventListener("input", () => {
    document.querySelector("#transition-note-count").textContent = noteField.value.length;
    if (noteField.value.trim()) clearNoteError();
  });
  closeConfirmation.addEventListener("change", () => {
    if (closeConfirmation.checked) clearCloseError();
  });
  document.querySelector("#transition-cancel").addEventListener("click", clearTransition);

  transitionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!pendingTransition) return;

    if (pendingTransition.targetState === "Closed") {
      if (!closeConfirmation.checked) {
        showCloseError("Please confirm that the reported issue has been resolved.");
        return;
      }
      clearCloseError();
    } else if (pendingTransition.noteRequired && !noteField.value.trim()) {
      showNoteError(requiredNoteMessage());
      return;
    } else {
      clearNoteError();
    }

    transitionSubmit.disabled = true;
    try {
      const body = { state: pendingTransition.targetState };
      if (!noteField.disabled && noteField.value.trim()) body.note = noteField.value.trim();
      await CampusAPI.jsonMutation(`/api/requests/${requestId}/state`, "PATCH", body);
      feedback.className = "alert d-none";
      await loadDetail();
    } catch (error) {
      const messages = error.messages || ["Unable to update the request state."];
      const backendMessage = messages.join(" ");
      if (
        pendingTransition &&
        pendingTransition.noteRequired &&
        (error.status === 400 || error.status === 422)
      ) {
        if (/hold reason|required|resolution|reopen/i.test(backendMessage)) {
          showNoteError(requiredNoteMessage());
        } else {
          showNoteError(backendMessage);
        }
      }
      CampusAPI.showFeedback(feedback, messages);
    } finally {
      transitionSubmit.disabled = false;
    }
  });

  await loadDetail();
});
