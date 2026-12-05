document.addEventListener("DOMContentLoaded", async () => {
  const user = await CampusAPI.requireAuth();
  if (!user) return;

  const roleLabel = document.querySelector("#dashboard-user-role");
  roleLabel.textContent = user.role === "Agent" ? "Agent dashboard" : "Requester dashboard";
  document.querySelector("#new-request-button").classList.toggle("d-none", user.role !== "Requester");
  document.querySelector("#state-filter-wrap").classList.toggle("d-none", user.role !== "Agent");

  const searchInput = document.querySelector("#search-input");
  const priorityFilter = document.querySelector("#priority-filter");
  const stateFilter = document.querySelector("#state-filter");
  const loading = document.querySelector("#dashboard-loading");
  const empty = document.querySelector("#dashboard-empty");
  const tableWrap = document.querySelector("#request-table-wrap");
  const tableBody = document.querySelector("#request-table-body");
  const feedback = document.querySelector("#dashboard-feedback");
  let searchTimer;

  function badgeClass(prefix, value) {
    const key = value.toLowerCase().replaceAll(" ", "-").replaceAll("&", "and");
    return `badge ${prefix}-${key}`;
  }

  function appendCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
  }

  function updateSummary(requests) {
    const counts = {
      total: requests.length,
      new: 0,
      "in-progress": 0,
      "on-hold": 0,
      resolved: 0,
      closed: 0,
    };
    requests.forEach((request) => {
      const key = request.state.toLowerCase().replaceAll(" ", "-");
      if (Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
    });
    document.querySelector("#count-total").textContent = counts.total;
    document.querySelector("#count-new").textContent = counts.new;
    document.querySelector("#count-in-progress").textContent = counts["in-progress"];
    document.querySelector("#count-on-hold").textContent = counts["on-hold"];
    document.querySelector("#count-resolved").textContent = counts.resolved;
    document.querySelector("#count-closed").textContent = counts.closed;
  }

  function renderRequests(requests) {
    tableBody.replaceChildren();
    updateSummary(requests);
    if (!requests.length) {
      empty.classList.remove("d-none");
      tableWrap.classList.add("d-none");
      return;
    }

    empty.classList.add("d-none");
    tableWrap.classList.remove("d-none");
    requests.forEach((request) => {
      const row = document.createElement("tr");
      const numberCell = document.createElement("td");
      const link = document.createElement("a");
      link.href = `/requests/${request.id}`;
      link.textContent = request.request_number;
      link.className = "fw-semibold";
      numberCell.appendChild(link);
      row.appendChild(numberCell);
      appendCell(row, request.title);

      const stateCell = document.createElement("td");
      const stateBadge = document.createElement("span");
      stateBadge.className = badgeClass("state-badge", request.state);
      stateBadge.textContent = request.state;
      stateCell.appendChild(stateBadge);
      row.appendChild(stateCell);

      const priorityCell = document.createElement("td");
      const priorityBadge = document.createElement("span");
      priorityBadge.className = badgeClass("priority-badge", request.priority);
      priorityBadge.textContent = request.priority;
      priorityCell.appendChild(priorityBadge);
      row.appendChild(priorityCell);

      appendCell(row, request.requester?.name || "Unknown");
      appendCell(row, request.assigned_agent?.name || "Unassigned");
      appendCell(row, CampusAPI.formatTimestamp(request.created_at));
      appendCell(row, CampusAPI.formatTimestamp(request.updated_at));
      tableBody.appendChild(row);
    });
  }

  async function loadRequests() {
    loading.classList.remove("d-none");
    empty.classList.add("d-none");
    tableWrap.classList.add("d-none");
    feedback.className = "alert d-none";

    const params = new URLSearchParams();
    const search = searchInput.value.trim();
    if (search) params.set("search", search);
    if (priorityFilter.value) params.set("priority", priorityFilter.value);
    if (user.role === "Agent" && stateFilter.value) params.set("state", stateFilter.value);
    const hasFilters = Boolean(search || priorityFilter.value || (user.role === "Agent" && stateFilter.value));
    document.querySelector("#summary-context").textContent = hasFilters
      ? "Summary of authorized requests matching the current filters."
      : "Summary of all authorized requests.";

    const query = params.toString();
    try {
      const requests = await CampusAPI.request(`/api/requests${query ? `?${query}` : ""}`);
      renderRequests(requests);
    } catch (error) {
      CampusAPI.showFeedback(feedback, error.messages || ["Unable to load requests."]);
    } finally {
      loading.classList.add("d-none");
    }
  }

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadRequests, 300);
  });
  priorityFilter.addEventListener("change", loadRequests);
  stateFilter.addEventListener("change", loadRequests);
  await loadRequests();
});
