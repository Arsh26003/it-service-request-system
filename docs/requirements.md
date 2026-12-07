# Requirements Traceability Matrix

**Project:** Campus IT Service Request Tracker
**Last updated:** December 7, 2026
**Source:** UTSC Application Developer — Technical Assignment & Presentation, pages 1–4

## 1. Status Definitions

- **Implemented:** Functionality exists in the application.
- **Automated verification passed:** The corresponding automated tests passed in the latest full run.
- **Manual verification:** The scenario was exercised manually; it is distinct from repeatable automated coverage.
- **Pending:** A specifically identified implementation or verification task remains outstanding.

Manual verification does not replace automated testing. The ten requirements below are the original mandatory assignment requirements. The Smart Request Assistant and UI modernization are optional enhancements and do not replace or alter these requirements.

## 2. Mandatory Requirements

| ID | Requirement | Implementation Evidence | Status |
|---|---|---|---|
| R01 | Sign-in and roles | Authentication router, security service, User model, seed script and documented demo accounts | Implemented; authentication tests passed |
| R02 | Submit a request | Creation schema, POST endpoint, request service and requester form | Implemented; creation tests passed; invalid input manually retested in browser |
| R03 | View requests | List/detail endpoints, authorization, filtering and nested user summaries | Implemented; record-isolation test passed; requester/agent workflows manually exercised |
| R04 | Work a request | Assignment and state-update endpoints with agent controls | Implemented; assignment/lifecycle tests passed; agent workflows manually exercised |
| R05 | Lifecycle rules | Centralized lifecycle validation and frontend validation feedback | Implemented; lifecycle regressions passed; manual feedback informed validation refinements |
| R06 | History | RequestHistory model, transactional state updates and history endpoint | Implemented; history persistence test passed; history view manually exercised |
| R07 | REST API | JSON endpoints, generated OpenAPI documentation and README endpoint reference | Implemented; API/security tests passed |
| R08 | Database | SQLite, SQLAlchemy, Alembic migrations, constraints and seed script | Implemented; tests use an isolated temporary database; clean-clone setup remains unverified |
| R09 | Automated tests | Pytest and TestClient suite in `tests/` | 39 passed, 1 existing deprecation warning in 5.15s on December 7, 2026; all mandatory scenarios covered |
| R10 | README | Setup, architecture, API, test, AI-use and scope documentation | Updated; content review complete |

## 3. Detailed Acceptance Criteria

### R01 — Sign-in and Roles

- [x] Requester and Agent roles.
- [x] At least two seeded requester accounts.
- [x] At least one seeded agent account.
- [x] Working backend authentication.
- [x] Invalid credentials rejected.
- [x] Login user interface.
- [x] Demo credentials documented in README.

### R02 — Submit a Request

- [x] Title and description supported.
- [x] Hardware, Software, Account & Access, Network and Other categories.
- [x] Low, Medium and High priorities.
- [x] Server-side validation.
- [x] Invalid input rejected.
- [x] Request creation interface.
- [x] Validation feedback implemented; lifecycle and closure messages manually verified.
- [x] Invalid creation input manually retested in browser; required fields validated and incomplete submission prevented.
- [x] Successful submission feedback.

### R03 — View Requests

- [x] Requesters can access only their own requests.
- [x] Agents can access all requests.
- [x] Agents can filter by state.
- [x] Unique request number returned.
- [x] Title, state and priority returned.
- [x] Requester and assigned agent names returned.
- [x] Creation and update dates returned.
- [x] Display all required information in the interface.
- [x] Verify frontend record visibility.

### R04 — Work a Request

- [x] Agent self-assignment.
- [x] Automatic assignment during New to In Progress when unassigned.
- [x] Agent lifecycle operations.
- [x] Assignment controls in the interface.
- [x] Lifecycle controls in the interface.

### R05 — Lifecycle Rules

- [x] Allowed transitions enforced on the server.
- [x] Role permissions enforced.
- [x] Invalid transitions rejected.
- [x] Hold reason required.
- [x] Resolution notes required.
- [x] Reopen reason required.
- [x] Closed state is terminal.
- [x] Explicit closure confirmation in the interface.
- [x] Automated lifecycle regression verification.

### R06 — History

- [x] Every successful state change recorded.
- [x] Actor recorded.
- [x] Timestamp recorded.
- [x] Previous and new state recorded.
- [x] Associated note recorded.
- [x] State update and history insertion are transactional.
- [x] Actor display name returned.
- [x] History displayed on the request details page.

### R07 — REST API

- [x] JSON list endpoint.
- [x] JSON view endpoint.
- [x] JSON create endpoint.
- [x] JSON state update endpoint.
- [x] Appropriate HTTP methods.
- [x] Appropriate HTTP status codes.
- [x] Interactive Swagger documentation.
- [x] Document endpoints in README or include an OpenAPI file or Postman collection.
- [x] Final API regression verification.

### R08 — Database

- [x] Relational database.
- [x] Persistent request storage.
- [x] Database schema migrations.
- [x] Foreign key constraints.
- [x] Fictional seeded demo accounts.
- [ ] Verify database setup from a fresh repository clone.

### R09 — Automated Tests

Mandatory:

- [x] Valid transition succeeds.
- [x] Invalid transition is rejected.
- [x] Requester cannot view another requester's request.

Additional automated coverage (passed unless noted):

- [x] Authentication.
- [x] Unauthenticated access.
- [x] CSRF protection.
- [x] Invalid input validation.
- [x] Mandatory transition notes.
- [x] Automatic assignment.
- [x] History persistence.
- [x] Smart Request Assistant category/priority behavior, abstention and API security.
- Closed-state restrictions: manually verified; not automated.
- Search combined with record-level authorization: not automated.
- Repeated self-assignment: manually verified; not automated.

Latest full run: **39 passed, 1 existing deprecation warning in 5.15s (December 7, 2026)**. `python -m pip check` found no broken requirements.

### R10 — README

- [x] Project overview.
- [x] Installation instructions.
- [x] Environment configuration.
- [x] Database migration and seed instructions.
- [x] Application execution instructions.
- [x] Demo accounts and credentials.
- [x] Short architecture overview.
- [x] API documentation, including the optional suggestion endpoint.
- [x] Assumptions.
- [x] AI Usage section.
- [x] Automated test execution instructions.
- [x] Future improvements.

## 4. Lifecycle Verification Matrix

| ID | Scenario | Expected Result | Manual Status | Automated Status |
|---|---|---|---|---|
| LC01 | Agent: New to In Progress | Success; auto-assign if unassigned | Passed manually | Passed |
| LC02 | Agent: In Progress to On Hold with reason | Success | Passed manually | Not automated |
| LC03 | Agent: In Progress to On Hold without reason | HTTP 400 | Passed manually | Passed |
| LC04 | Agent: On Hold to In Progress | Success | Passed manually | Not automated |
| LC05 | Agent: In Progress to Resolved with notes | Success | Passed manually | Not automated |
| LC06 | Agent: Resolve without notes | HTTP 400 | Passed manually | Passed |
| LC07 | Requester: Own Resolved to In Progress with reason | Success | Passed manually | Not automated |
| LC08 | Requester: Reopen without reason | HTTP 400 | Passed manually | Not automated |
| LC09 | Requester: Own Resolved to Closed | Success | Passed manually | Not automated |
| LC10 | Agent: Resolved to Closed | Success | Passed manually | Not automated |
| LC11 | Agent: New to Resolved | HTTP 400 | Not separately confirmed | Passed |
| LC12 | Requester: In Progress to Resolved | HTTP 403 | Passed manually | Not automated |
| LC13 | Agent: Resolved to In Progress | HTTP 403 | Passed manually | Not automated |
| LC14 | Any transition from Closed | HTTP 400 | Passed manually | Not automated |
| LC15 | Requester accesses another requester's request | HTTP 403 | Passed manually | Passed |

## 5. Additional Enhancements

| ID | Enhancement | Status |
|---|---|---|
| E01 | Argon2 password hashing | Implemented |
| E02 | CSRF protection and token rotation | Implemented |
| E03 | Search by title or request number | Implemented |
| E04 | Priority filtering | Implemented |
| E05 | Idempotent self-assignment | Implemented |
| E06 | Nested user response schemas | Implemented |
| E07 | Joined eager loading | Implemented; core API regression suite passed |
| E08 | Centralized database error handling | Implemented; failure-path testing pending |
| E09 | Application health endpoint | Implemented |
| E10 | Dashboard summary cards and visual status indicators | Implemented; manually observed |
| E11 | Modernized two-tier navigation, shared branding, refined visual hierarchy and request-detail Actions card spacing/layout | Implemented; refined through user-acceptance testing; rendered layout checked across roles, assignment states and lifecycle states |
| E12 | Role-specific requester and agent dashboard summaries | Implemented; requester/agent visibility remains authorization-scoped |
| E13 | Accessibility-oriented labels, focus, live feedback and responsive styling | Implemented; no formal WCAG/AODA audit or complete manual accessibility review |
| E14 | Optional Smart Request Assistant with TF-IDF category guidance and impact-based priority rules | Implemented; verified by the 39-test suite on December 7, 2026; not production-validated |

## 6. Repository Compliance

- [x] Repository hosted on GitHub.
- [x] Incremental development commits.
- [x] Commit history preserved.
- [x] Environment configuration template.
- [x] Git ignore rules for sensitive and generated files.
- [x] Fictional demo accounts.
- [ ] Record final repository security check results.
- [ ] Verify no accidentally committed secrets.
- [ ] Verify clean installation from repository clone.
- [x] Repository is public; private-repository panel access configuration is not applicable.
- [ ] Freeze repository following submission.

## 7. Presentation and Demo Requirements

The eight-slide presentation is prepared and finalized. Remaining checklist items cover the final presentation rehearsal and demo readiness.

- [x] Prepare the eight-slide presentation.
- [ ] Demonstrate requester sign-in.
- [ ] Demonstrate request submission.
- [ ] Demonstrate invalid input handling.
- [ ] Demonstrate agent sign-in.
- [ ] Demonstrate lifecycle progression to Resolved.
- [ ] Demonstrate rejection of an invalid transition.
- [ ] Demonstrate record-level authorization.
- [ ] Show request history.
- [ ] Demonstrate at least one REST API call.
- [x] Run automated tests (39 passed, 1 existing warning; December 7, 2026).
- [ ] Rehearse presentation within 10 minutes.
- [ ] Prepare backup screenshots or a recording of three minutes or less.
- [ ] Verify Zoom screen sharing.

## 8. Submission Checklist

- [x] All ten mandatory requirements implemented.
- [x] Automated tests pass.
- [x] README complete.
- [x] AI Usage disclosure updated with contribution and verification scope.
- [ ] Repository security verified.
- [x] Repository access confirmed (public repository).
- [x] Presentation slides finalized (eight slides).
- [ ] Repository URL included in submission email.
- [ ] Slides attached to submission email.
- [ ] Submit before December 8, 2026, at 12:00 PM EST.
- [ ] Make no repository changes after submission.

## 9. Verification Notes

This matrix is based on the assignment, source-code inspection and manual testing. The latest automated run on December 7, 2026 returned **39 passed, 1 warning in 5.15s**; `python -m pip check` returned “No broken requirements found.” The warning is an existing Starlette/HTTPX `TestClient` deprecation. JavaScript syntax, Jinja template rendering, CSS structure and `git diff --check` also passed.

Automated API tests and manual browser checks are separate. I manually verified invalid request creation in the browser: required fields were validated and an incomplete request could not be submitted. I also manually tested REST API operations for authentication, CSRF, request creation and retrieval, authorization, lifecycle transitions and history, and used the browser to exercise requester and agent workflows. I visually checked the refined request-detail Actions card with assigned and unassigned requests and across the role/state render paths; narrow-screen layout remained usable. A desktop visual inspection of the login page was also performed. User-acceptance testing identified missing lifecycle feedback and Smart Request Assistant priority/UI issues; I corrected the feedback, priority rules and presentation, then added regression coverage. I also manually verified a multi-student campus-account scenario, which recommended **Account & Access** and **High**. A systematic keyboard, screen-reader, zoom/reflow and formal accessibility evaluation and fresh-clone database setup remain pending.

The assistant is an optional enhancement, not an assignment requirement. It uses 60 fictional examples and simple priority phrase rules; no production-level accuracy, fairness or language-coverage validation has been performed. A manually edited category or priority remains protected even if cleared and automatic suggestions are re-enabled.

The README, design and requirements-traceability documentation are updated. Repository security review, secret scan, timed presentation rehearsal, backup demonstration preparation, Zoom screen-sharing verification and external submission steps remain outstanding.
