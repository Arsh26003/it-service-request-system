# Requirements Traceability Matrix

**Project:** Campus IT Service Request Tracker  
**Last updated:** December 5, 2026  
**Source:** UTSC Application Developer — Technical Assignment & Presentation, pages 1–4

## 1. Status Definitions

- **Implemented:** Functionality exists in the application.
- **Manually verified:** Successful manual execution has been reported.
- **Partial:** Some acceptance criteria remain outstanding.
- **Pending:** Implementation or verification has not been completed.

Manual verification does not replace automated testing.

## 2. Mandatory Requirements

| ID | Requirement | Implementation Evidence | Status |
|---|---|---|---|
| R01 | Sign-in and roles | Authentication router, security service, User model, seed script | Implemented; README confirmation pending |
| R02 | Submit a request | Creation schema, POST endpoint, request service | Implemented; core workflows manually verified |
| R03 | View requests | List and view endpoints, authorization, filtering, nested user summaries | Implemented; core workflows manually verified |
| R04 | Work a request | Assignment and state update endpoints | Implemented; core workflows manually verified |
| R05 | Lifecycle rules | Centralized lifecycle validation service | Implemented; manually verified |
| R06 | History | RequestHistory model, transactional state updates, history endpoint | Implemented; core workflows manually verified |
| R07 | REST API | JSON endpoints and generated OpenAPI documentation | Implemented; README API reference drafted |
| R08 | Database | SQLite, SQLAlchemy, Alembic migrations, seed script | Implemented; manually verified |
| R09 | Automated tests | Pytest and TestClient suite in tests/ | 12 passed; all mandatory scenarios covered |
| R10 | README | README draft prepared | Local save and final review pending |

## 3. Detailed Acceptance Criteria

### R01 — Sign-in and Roles

- [x] Requester and Agent roles.
- [x] At least two seeded requester accounts.
- [x] At least one seeded agent account.
- [x] Working backend authentication.
- [x] Invalid credentials rejected.
- [x] Login user interface.
- [ ] Demo credentials documented in README.

### R02 — Submit a Request

- [x] Title and description supported.
- [x] Hardware, Software, Account & Access, Network and Other categories.
- [x] Low, Medium and High priorities.
- [x] Server-side validation.
- [x] Invalid input rejected.
- [x] Request creation interface.
- [x] Validation feedback implemented; lifecycle and closure messages manually verified.
- [ ] Final retest of invalid creation input in browser.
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
- [ ] Document endpoints in README or include an OpenAPI file or Postman collection.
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
- Closed-state restrictions: manually verified; not automated.
- Search combined with record-level authorization: not automated.
- Repeated self-assignment: manually verified; not automated.

### R10 — README

- [ ] Project overview.
- [ ] Installation instructions.
- [ ] Environment configuration.
- [ ] Database migration and seed instructions.
- [ ] Application execution instructions.
- [ ] Demo accounts and credentials.
- [ ] Short architecture overview.
- [ ] API documentation.
- [ ] Assumptions.
- [ ] AI Usage section.
- [ ] Automated test execution instructions.
- [ ] Future improvements.

## 4. Lifecycle Verification Matrix

| ID | Scenario | Expected Result | Manual Status | Automated Status |
|---|---|---|---|---|
| LC01 | Agent: New to In Progress | Success; auto-assign if unassigned | Passed (reported) | Passed |
| LC02 | Agent: In Progress to On Hold with reason | Success | Passed (reported) | Not automated |
| LC03 | Agent: In Progress to On Hold without reason | HTTP 400 | Passed (reported) | Passed |
| LC04 | Agent: On Hold to In Progress | Success | Passed (reported) | Not automated |
| LC05 | Agent: In Progress to Resolved with notes | Success | Passed (reported) | Not automated |
| LC06 | Agent: Resolve without notes | HTTP 400 | Passed (reported) | Passed |
| LC07 | Requester: Own Resolved to In Progress with reason | Success | Passed (reported) | Not automated |
| LC08 | Requester: Reopen without reason | HTTP 400 | Passed (reported) | Not automated |
| LC09 | Requester: Own Resolved to Closed | Success | Passed (reported) | Not automated |
| LC10 | Agent: Resolved to Closed | Success | Passed (reported) | Not automated |
| LC11 | Agent: New to Resolved | HTTP 400 | Not separately confirmed | Passed |
| LC12 | Requester: In Progress to Resolved | HTTP 403 | Passed (reported) | Not automated |
| LC13 | Agent: Resolved to In Progress | HTTP 403 | Passed (reported) | Not automated |
| LC14 | Any transition from Closed | HTTP 400 | Passed (reported) | Not automated |
| LC15 | Requester accesses another requester's request | HTTP 403 | Passed (reported) | Passed |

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
- [ ] Confirm panel access if repository remains private.
- [ ] Freeze repository following submission.

## 7. Presentation and Demo Requirements

The checklist below refers to the final presentation rehearsal, not development testing.

- [ ] Prepare approximately 5–8 slides.
- [ ] Demonstrate requester sign-in.
- [ ] Demonstrate request submission.
- [ ] Demonstrate invalid input handling.
- [ ] Demonstrate agent sign-in.
- [ ] Demonstrate lifecycle progression to Resolved.
- [ ] Demonstrate rejection of an invalid transition.
- [ ] Demonstrate record-level authorization.
- [ ] Show request history.
- [ ] Demonstrate at least one REST API call.
- [ ] Run automated tests.
- [ ] Rehearse presentation within 10 minutes.
- [ ] Prepare backup screenshots or a recording of three minutes or less.
- [ ] Verify Zoom screen sharing.

## 8. Submission Checklist

- [ ] All mandatory requirements satisfied.
- [x] Automated tests pass.
- [ ] README complete.
- [ ] AI Usage disclosure accurate and complete.
- [ ] Repository security verified.
- [ ] Repository access confirmed.
- [ ] Presentation slides finalized.
- [ ] Repository URL included in submission email.
- [ ] Slides attached to submission email.
- [ ] Submit before December 8, 2026, at 12:00 PM EST.
- [ ] Make no repository changes after submission.

## 9. Verification Notes

The current matrix is based on the official assignment, source-code review and reported manual testing.

Frontend implementation and core browser workflows are complete. The local Pytest run on December 5 returned **12 passed, 1 warning in 2.94s**. The warning concerns the Starlette/HTTPX integration deprecation. All three mandatory automated scenarios passed.

The latest backend cleanup, eager-loading changes and centralized exception handler were implemented after the reviewed repository snapshot. The core API regression suite has since passed; targeted database failure-path and concurrency testing were not performed.

README content has been drafted but its local save and final review have not been confirmed. Fresh-clone setup, final repository audit, remaining browser checks, presentation rehearsal and submission remain outstanding. Frontend and test implementation evidence is based on reported results and screenshots, not a new independent source audit.
