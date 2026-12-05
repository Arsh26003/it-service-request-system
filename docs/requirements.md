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
| R01 | Sign-in and roles | Authentication router, security service, User model, seed script | Partial — UI and README pending |
| R02 | Submit a request | Creation schema, POST endpoint, request service | Partial — UI pending |
| R03 | View requests | List and view endpoints, authorization, filtering, nested user summaries | Partial — UI pending |
| R04 | Work a request | Assignment and state update endpoints | Partial — UI pending |
| R05 | Lifecycle rules | Centralized lifecycle validation service | Implemented; manually verified |
| R06 | History | RequestHistory model, transactional state updates, history endpoint | Partial — UI pending |
| R07 | REST API | JSON endpoints and generated OpenAPI documentation | Partial — final repository API documentation pending |
| R08 | Database | SQLite, SQLAlchemy, Alembic migrations, seed script | Implemented; manually verified |
| R09 | Automated tests | Planned Pytest and TestClient suite | Pending |
| R10 | README | Planned repository documentation | Pending |

## 3. Detailed Acceptance Criteria

### R01 — Sign-in and Roles

- [x] Requester and Agent roles.
- [x] At least two seeded requester accounts.
- [x] At least one seeded agent account.
- [x] Working backend authentication.
- [x] Invalid credentials rejected.
- [ ] Login user interface.
- [ ] Demo credentials documented in README.

### R02 — Submit a Request

- [x] Title and description supported.
- [x] Hardware, Software, Account & Access, Network and Other categories.
- [x] Low, Medium and High priorities.
- [x] Server-side validation.
- [x] Invalid input rejected.
- [ ] Request creation interface.
- [ ] Clear validation messages displayed in the interface.
- [ ] Successful submission feedback.

### R03 — View Requests

- [x] Requesters can access only their own requests.
- [x] Agents can access all requests.
- [x] Agents can filter by state.
- [x] Unique request number returned.
- [x] Title, state and priority returned.
- [x] Requester and assigned agent names returned.
- [x] Creation and update dates returned.
- [ ] Display all required information in the interface.
- [ ] Verify frontend record visibility.

### R04 — Work a Request

- [x] Agent self-assignment.
- [x] Automatic assignment during New to In Progress when unassigned.
- [x] Agent lifecycle operations.
- [ ] Assignment controls in the interface.
- [ ] Lifecycle controls in the interface.

### R05 — Lifecycle Rules

- [x] Allowed transitions enforced on the server.
- [x] Role permissions enforced.
- [x] Invalid transitions rejected.
- [x] Hold reason required.
- [x] Resolution notes required.
- [x] Reopen reason required.
- [x] Closed state is terminal.
- [ ] Explicit closure confirmation in the interface.
- [ ] Automated lifecycle regression verification.

### R06 — History

- [x] Every successful state change recorded.
- [x] Actor recorded.
- [x] Timestamp recorded.
- [x] Previous and new state recorded.
- [x] Associated note recorded.
- [x] State update and history insertion are transactional.
- [x] Actor display name returned.
- [ ] History displayed on the request details page.

### R07 — REST API

- [x] JSON list endpoint.
- [x] JSON view endpoint.
- [x] JSON create endpoint.
- [x] JSON state update endpoint.
- [x] Appropriate HTTP methods.
- [x] Appropriate HTTP status codes.
- [x] Interactive Swagger documentation.
- [ ] Document endpoints in README or include an OpenAPI file or Postman collection.
- [ ] Final API regression verification.

### R08 — Database

- [x] Relational database.
- [x] Persistent request storage.
- [x] Database schema migrations.
- [x] Foreign key constraints.
- [x] Fictional seeded demo accounts.
- [ ] Verify database setup from a fresh repository clone.

### R09 — Automated Tests

Mandatory:

- [ ] Valid transition succeeds.
- [ ] Invalid transition is rejected.
- [ ] Requester cannot view another requester's request.

Additional planned coverage:

- [ ] Authentication.
- [ ] Unauthenticated access.
- [ ] CSRF protection.
- [ ] Invalid input validation.
- [ ] Mandatory transition notes.
- [ ] Automatic assignment.
- [ ] History persistence.
- [ ] Closed-state restrictions.
- [ ] Search and record-level authorization.
- [ ] Repeated self-assignment.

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
| LC01 | Agent: New to In Progress | Success; auto-assign if unassigned | Passed (reported) | Pending |
| LC02 | Agent: In Progress to On Hold with reason | Success | Passed (reported) | Pending |
| LC03 | Agent: In Progress to On Hold without reason | HTTP 400 | Passed (reported) | Pending |
| LC04 | Agent: On Hold to In Progress | Success | Passed (reported) | Pending |
| LC05 | Agent: In Progress to Resolved with notes | Success | Passed (reported) | Pending |
| LC06 | Agent: Resolve without notes | HTTP 400 | Passed (reported) | Pending |
| LC07 | Requester: Own Resolved to In Progress with reason | Success | Passed (reported) | Pending |
| LC08 | Requester: Reopen without reason | HTTP 400 | Passed (reported) | Pending |
| LC09 | Requester: Own Resolved to Closed | Success | Passed (reported) | Pending |
| LC10 | Agent: Resolved to Closed | Success | Requires explicit verification | Pending |
| LC11 | Agent: New to Resolved | HTTP 400 | Requires explicit verification | Pending |
| LC12 | Requester: In Progress to Resolved | HTTP 403 | Passed (reported) | Pending |
| LC13 | Agent: Resolved to In Progress | HTTP 403 | Passed (reported) | Pending |
| LC14 | Any transition from Closed | HTTP 400 | Passed (reported) | Pending |
| LC15 | Requester accesses another requester's request | HTTP 403 | Passed (reported) | Pending |

## 5. Additional Enhancements

| ID | Enhancement | Status |
|---|---|---|
| E01 | Argon2 password hashing | Implemented |
| E02 | CSRF protection and token rotation | Implemented |
| E03 | Search by title or request number | Implemented |
| E04 | Priority filtering | Implemented |
| E05 | Idempotent self-assignment | Implemented |
| E06 | Nested user response schemas | Implemented |
| E07 | Joined eager loading | Implemented; regression verification pending |
| E08 | Centralized database error handling | Implemented; failure-path testing pending |
| E09 | Application health endpoint | Implemented |
| E10 | Dashboard summary cards and visual status indicators | Planned |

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
- [ ] Automated tests pass.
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

Frontend implementation, automated testing, final documentation and end-to-end verification remain outstanding.

The latest backend cleanup, eager-loading changes and centralized exception handler were implemented after the reviewed repository snapshot. These changes require final regression verification.

This document will be updated as acceptance criteria are completed and verified.
