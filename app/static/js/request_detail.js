document.addEventListener("DOMContentLoaded", async () => {
  const user = await CampusAPI.requireAuth();
  if (!user) return;

  const requestId = Number(document.querySelector("#detail-request-id").textContent);
  const loading = document.querySelector("#detail-loading");
  const content = document.querySelector("#detail-content");
  const feedback = document.querySelector("#detail-feedback");
  const statusMessage = document.querySelector("#detail-status-message");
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

  function renderProgress(state) {
    const steps = [
      document.querySelector("#progress-submitted"),
      document.querySelector("#progress-working"),
      document.querySelector("#progress-resolved"),
      document.querySelector("#progress-closed"),
    ];
    const currentIndex = state === "New" ? 0
      : state === "In Progress" || state === "On Hold" ? 1
        : state === "Resolved" ? 2 : 3;

    steps.forEach((step, index) => {
      step.classList.toggle("is-complete", index < currentIndex);
      step.classList.toggle("is-current", index === currentIndex);
      if (index === currentIndex) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });

    const current = document.querySelector("#status-current");
    current.textContent = state;
    current.className = badgeClass("state-badge", state);
    document.querySelector("#status-hold-note").classList.toggle("d-none", state !== "On Hold");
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
    noteField.removeAttribute("aria-invalid");
    noteError.textContent = "";
    noteError.classList.remove("d-block");
  }

  function showNoteError(message) {
    noteField.classList.add("is-invalid");
    noteField.setAttribute("aria-invalid", "true");
    noteError.textContent = message;
    noteError.classList.add("d-block");
    noteField.focus();
  }

  function clearCloseError() {
    closeConfirmation.classList.remove("is-invalid");
    closeConfirmation.removeAttribute("aria-invalid");
    closeError.textContent = "";
    closeError.classList.remove("d-block");
  }

  function showCloseError(message) {
    closeConfirmation.classList.add("is-invalid");
    closeConfirmation.setAttribute("aria-invalid", "true");
    closeError.textContent = message;
    closeError.classList.add("d-block");
    closeConfirmation.focus();
  }

  function openTransition(targetState, label, noteRequired, noteLabelText) {
    statusMessage.textContent = "";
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
        button.setAttribute("aria-busy", "true");
        button.textContent = "Assigning...";
        try {
          await CampusAPI.jsonMutation(`/api/requests/${requestId}/assign`, "PATCH");
          feedback.className = "alert d-none";
          statusMessage.textContent = "Request assigned to you.";
          await loadDetail();
        } catch (error) {
          CampusAPI.showFeedback(feedback, error.messages || ["Unable to assign this request."]);
          button.disabled = false;
          button.textContent = "Assign to me";
        } finally {
          button.removeAttribute("aria-busy");
        }
      });
      assignmentAction.appendChild(button);
      assignmentAction.className = "mb-3";
      hasActions = true;
    } else if (user.role === "Agent" && request.assigned_agent) {
      const assigned = document.createElement("p");
      assigned.className = "text-secondary mb-0";
      assigned.textContent = `Assigned to ${request.assigned_agent.name}.`;
      assignmentAction.appendChild(assigned);
      assignmentAction.className = "mb-3";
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
        title.className = "timeline-title d-flex align-items-center gap-2 flex-wrap";
        const previousState = document.createElement("span");
        previousState.className = badgeClass("state-badge", entry.previous_state);
        previousState.textContent = entry.previous_state;
        const arrow = document.createElement("span");
        arrow.className = "timeline-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        const newState = document.createElement("span");
        newState.className = badgeClass("state-badge", entry.new_state);
        newState.textContent = entry.new_state;
        title.append(previousState, arrow, newState);
        const meta = document.createElement("div");
        meta.className = "timeline-meta";
        meta.textContent = `${entry.changed_by?.name || "Unknown"} · ${CampusAPI.formatTimestamp(entry.created_at)}`;
        item.appendChild(title);
        item.appendChild(meta);
        if (entry.note) {
          const note = document.createElement("p");
          note.className = "timeline-note";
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
      document.querySelector("#status-updated").textContent = `Updated ${CampusAPI.formatTimestamp(request.updated_at)}`;
      renderProgress(request.state);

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
    transitionSubmit.setAttribute("aria-busy", "true");
    try {
      const body = { state: pendingTransition.targetState };
      if (!noteField.disabled && noteField.value.trim()) body.note = noteField.value.trim();
      await CampusAPI.jsonMutation(`/api/requests/${requestId}/state`, "PATCH", body);
      feedback.className = "alert d-none";
      statusMessage.textContent = `Request status updated to ${pendingTransition.targetState}.`;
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
      transitionSubmit.removeAttribute("aria-busy");
    }
  });

  await loadDetail();
});
