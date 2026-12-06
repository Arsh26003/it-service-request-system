document.addEventListener("DOMContentLoaded", async () => {
  const user = await CampusAPI.requireAuth();
  if (!user) return;

  const roleLabel = document.querySelector("#dashboard-user-role");
  const greeting = document.querySelector("#dashboard-greeting");
  const description = document.querySelector("#dashboard-description");
  const listDescription = document.querySelector("#request-list-description");
  const resultCount = document.querySelector("#request-result-count");
  const isAgent = user.role === "Agent";
  document.querySelector("#status-distribution").classList.toggle("d-none", !isAgent);
  document.querySelector("#total-requests-label").textContent = isAgent ? "Total requests" : "My requests";
  roleLabel.textContent = isAgent ? "Team queue" : "Your service desk";
  greeting.textContent = isAgent ? "Request queue" : `Welcome back, ${user.name}`;
  description.textContent = isAgent
    ? "Prioritize incoming work and keep requests moving."
    : "Your IT requests and their latest updates, all in one place.";
  listDescription.textContent = isAgent
    ? "Review and manage requests from across campus."
    : "Follow the latest status of requests you have submitted.";
  document.querySelector("#main-content").classList.add(isAgent ? "dashboard-agent" : "dashboard-requester");
  document.querySelector("#new-request-button").classList.toggle("d-none", user.role !== "Requester");
  document.querySelector("#empty-create-link").classList.toggle("d-none", user.role !== "Requester");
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

    const distribution = [
      { key: "new", count: counts.new },
      { key: "in-progress", count: counts["in-progress"] },
      { key: "on-hold", count: counts["on-hold"] },
      { key: "resolved", count: counts.resolved },
      { key: "closed", count: counts.closed },
    ];
    const emptyMessage = document.querySelector("#status-distribution-empty");
    emptyMessage.classList.toggle("d-none", counts.total > 0);

    distribution.forEach(({ key, count }) => {
      const percentage = counts.total ? (count / counts.total) * 100 : 0;
      document.querySelector(`#distribution-${key}`).textContent = `${count} (${Math.round(percentage)}%)`;
      document.querySelector(`#status-segment-${key}`).style.width = `${percentage}%`;
    });
  }

  function renderRequests(requests) {
    tableBody.replaceChildren();
    updateSummary(requests);
    resultCount.textContent = `${requests.length} ${requests.length === 1 ? "request" : "requests"}`;
    if (!requests.length) {
      const noFilters = !searchInput.value.trim() && !priorityFilter.value && !(isAgent && stateFilter.value);
      const emptyTitle = empty.querySelector("h2");
      const emptyDescription = empty.querySelector("p");
      if (!isAgent && noFilters) {
        emptyTitle.textContent = "No requests yet";
        emptyDescription.textContent = "Submit a request to get help, then follow its progress here.";
      } else if (isAgent && noFilters) {
        emptyTitle.textContent = "Your queue is clear";
        emptyDescription.textContent = "New requests will appear here when they come in.";
      } else {
        emptyTitle.textContent = "No matching requests";
        emptyDescription.textContent = "Try changing your search or filters.";
      }
      empty.classList.remove("d-none");
      tableWrap.classList.add("d-none");
      return;
    }

    empty.classList.add("d-none");
    tableWrap.classList.remove("d-none");
    requests.forEach((request) => {
      const row = document.createElement("tr");
      if (isAgent && request.priority === "High") row.classList.add("priority-high-row");
      if (isAgent && !request.assigned_agent) row.classList.add("unassigned-row");
      const numberCell = document.createElement("td");
      const link = document.createElement("a");
      link.href = `/requests/${request.id}`;
      link.textContent = request.request_number;
      link.className = "request-number-link";
      link.setAttribute("aria-label", `Open request ${request.request_number}: ${request.title}`);
      numberCell.appendChild(link);
      row.appendChild(numberCell);
      const titleCell = document.createElement("td");
      titleCell.className = "request-title-cell";
      titleCell.textContent = request.title;
      row.appendChild(titleCell);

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

      const requesterCell = document.createElement("td");
      requesterCell.className = "muted-cell";
      requesterCell.textContent = request.requester?.name || "Unknown";
      row.appendChild(requesterCell);
      const agentCell = document.createElement("td");
      agentCell.className = request.assigned_agent ? "muted-cell" : "unassigned-cell";
      agentCell.textContent = request.assigned_agent?.name || "Unassigned";
      row.appendChild(agentCell);
      const createdCell = document.createElement("td");
      createdCell.className = "muted-cell";
      createdCell.textContent = CampusAPI.formatTimestamp(request.created_at);
      row.appendChild(createdCell);
      const updatedCell = document.createElement("td");
      updatedCell.className = "muted-cell";
      updatedCell.textContent = CampusAPI.formatTimestamp(request.updated_at);
      row.appendChild(updatedCell);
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
