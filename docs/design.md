## Design Revision 0.2 — December 4, 2026

### Implementation milestone: Core backend functionality

#### Authentication and security

- Session-based authentication using Starlette SessionMiddleware.
- Argon2 password hashing and verification.
- Signed session cookies with a one-hour configured maximum age.
- Secret key loaded through environment configuration.
- CSRF protection for state-changing requests.
- CSRF token rotation following successful authentication.
- Role-based and record-level authorization enforced on the server.

#### REST API implementation

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /csrf-token | Retrieve session CSRF token |
| POST | /login | Authenticate user |
| GET | /me | Retrieve authenticated user |
| POST | /logout | Clear session |
| POST | /api/requests | Create service request |
| GET | /api/requests | List authorized requests |
| GET | /api/requests/{id} | Retrieve request details |
| PATCH | /api/requests/{id}/state | Update request state |
| PATCH | /api/requests/{id}/assign | Agent self-assignment |
| GET | /api/requests/{id}/history | Retrieve state history |

#### Business logic

- Requesters can create requests and access only their own records.
- Agents can access all requests and filter by state.
- Request numbers are generated independently of database primary keys.
- Lifecycle rules are centralized in a dedicated validation service.
- Mandatory hold, resolution and reopening notes are validated on the server.
- Agents are automatically assigned when starting an unassigned New request.
- Explicit self-assignment is supported.
- Closed requests cannot be modified through lifecycle or assignment operations.
- State updates and corresponding history records are committed within one database transaction.

#### Additional implementation decisions

- Request titles are limited to 200 characters.
- Descriptions are limited to 5,000 characters.
- Lifecycle notes are limited to 2,000 characters.
- Requests are listed newest first.
- History is returned chronologically.
- Repeated self-assignment is idempotent.
- Assignment to an already assigned request by another agent returns HTTP 409.
- Assignment alone does not generate a state-change history record.
- FastAPI's default schema validation errors return HTTP 422.

### Updated requirements tracker

| ID | Requirement | Status |
|---|---|---|
| R01 | Sign-in and roles | Backend implemented and manually tested; UI pending |
| R02 | Submit request | Backend implemented; UI pending |
| R03 | View requests | Backend implemented; display names and UI pending |
| R04 | Work and assign requests | Backend implemented and manually tested |
| R05 | Lifecycle rules | Implemented and manually tested |
| R06 | History tracking | Backend implemented and manually tested; UI pending |
| R07 | REST API | Mandatory endpoints implemented; final documentation pending |
| R08 | Database and migrations | Implemented |
| R09 | Automated tests | Pending |
| R10 | README and documentation | In progress |

### Manual verification

Successful manual testing was reported for:

- Authentication and logout.
- Invalid credentials and unauthenticated access.
- CSRF validation and token rotation.
- Request creation and retrieval.
- Record-level authorization.
- Agent state filtering.
- Valid and invalid lifecycle transitions.
- Mandatory lifecycle notes.
- Automatic and explicit agent assignment.
- Requester reopening and closure.
- Closed-state restrictions.
- History persistence and retrieval.

Automated regression tests remain pending.

### Known limitations and outstanding work

- ORM relationships and user display-name serialization require completion or verification.
- Concurrent state updates and assignment operations are not yet protected against stale reads.
- Production deployment would require HTTPS and secure cookie configuration.
- Login rate limiting is not implemented.
- Request number collision retry is not implemented.
- Frontend integration and end-to-end testing remain pending.
- Requester confirmation should be explicit in the closure interface.

### Optional enhancements

Subject to completion of mandatory requirements:

- Search by request title or number.
- Priority filtering.
- Dashboard summary cards.
- Visual history timeline.
- Responsive styling and clear feedback messages.

### AI-assisted development

ChatGPT was used for architecture discussions, implementation guidance, code generation, debugging and technical explanations. During the later development sessions, complete implementation blocks were generated with AI assistance and manually exercised through Swagger UI.

Further code review, automated testing and independent comprehension checks are planned.

GitHub Copilot or Claude may be used for frontend implementation. Actual usage will be documented after implementation.

### Revision history

| Version | Date | Changes |
|---|---|---|
| 0.1 | December 3, 2026 | Initial requirements, architecture and database design |
| 0.2 | December 4, 2026 | Authentication, authorization, REST APIs, lifecycle, assignment, history and manual verification |
