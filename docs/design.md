# Campus IT Service Request Tracker — Technical Design

**Version:** 1.0
**Last updated:** December 7, 2026
**Status:** Mandatory application requirements and optional Smart Request Assistant implemented; 39 automated tests passed; production and accessibility limitations remain

## 1. Project Overview

The Campus IT Service Request Tracker is a web application that allows campus users to submit IT service requests and IT agents to manage those requests through a defined lifecycle.

The application prioritizes security, maintainability, data integrity, usability and separation of concerns.

### Scope

- Requester and Agent authentication.
- Service request creation and retrieval.
- Role-based and record-level authorization.
- Agent assignment.
- Controlled lifecycle transitions.
- State-change history.
- REST API integration.
- Relational database persistence.
- Automated testing.
- Web-based user interface.
- Optional Smart Request Assistant for contextual category and priority suggestions.

The Smart Request Assistant is an optional enhancement, not one of the ten mandatory assignment requirements. Real single sign-on, external integrations and production deployment are outside the current project scope.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Application development |
| FastAPI | Web framework and REST API |
| SQLAlchemy | Object-relational mapping |
| SQLite | Relational database |
| Alembic | Database schema migrations |
| Pydantic | Data validation and serialization |
| Starlette SessionMiddleware | Session management |
| Argon2 | Password hashing |
| Uvicorn | ASGI application server |
| Jinja2, HTML, CSS and Bootstrap | Web interface and styling |
| JavaScript | Frontend interactions, API calls and validation feedback |
| scikit-learn | Local TF-IDF vectorization and cosine-similarity support |
| NumPy, SciPy, joblib and threadpoolctl | Pinned scikit-learn runtime dependencies |
| Pytest and HTTPX | Automated API integration testing |
| Git and GitHub | Version control |

## 3. System Architecture

The application follows a layered monolithic architecture.

```text
Browser / User Interface
          |
          v
FastAPI Routers
          |
          v
Authentication and Authorization
          |
          v
Business Logic / Services
          |
          v
SQLAlchemy ORM
          |
          v
SQLite Database
```

### Architectural Responsibilities

**Presentation layer**

Provides login, request listing, request creation and request detail interfaces using server-rendered templates and JavaScript interactions with the REST API. The browser presents role-appropriate controls while the backend remains responsible for authorization and business rules.

**API layer**

Handles HTTP requests, input validation, dependency resolution and response serialization.

**Service layer**

Contains authentication, authorization, lifecycle validation, request management and transaction logic. The optional request-assistant service calculates recommendations locally and does not persist recommendation inputs or outputs.

**Persistence layer**

Defines database models, relationships, constraints and database session management.

**Configuration layer**

Loads environment-specific settings without embedding actual secrets in source code.

### Optional Recommendation Path

The Create Request page debounces title and description changes and sends a same-origin `POST /api/requests/suggest` only when automatic suggestions are enabled and the input is meaningful. The route uses the existing database-backed requester authentication dependency to resolve the current user, validates CSRF and input lengths, then calls the optional service. Category reference examples are loaded from `app/data/request_examples.json`; scikit-learn is imported and the model fitted lazily on the first recommendation. The recommendation service does not persist submitted request text or recommendations, and it does not create or modify request records. A model or data initialization failure returns HTTP 503 for this optional endpoint without preventing the main application from starting.

## 4. Project Structure

```text
it-service-request-system/
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── dependencies.py
│   ├── enums.py
│   ├── models.py
│   ├── schemas.py
│   ├── security.py
│   ├── seed.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── pages.py
│   │   └── requests.py
│   ├── templates/
│   ├── static/
│   ├── data/
│   │   └── request_examples.json
│   └── services/
│       ├── __init__.py
│       ├── auth.py
│       ├── lifecycle.py
│       ├── permissions.py
│       ├── requests.py
│       └── request_assistant.py
├── migrations/
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_requests.py
│   └── test_request_assistant.py
├── docs/
│   ├── design.md
│   ├── requirements.md
│   └── request-assistant.md
├── README.md
├── alembic.ini
├── requirements.txt
├── .env.example
└── .gitignore
```

The tree summarizes the principal components rather than listing every frontend asset or router.

## 5. Database Design

The application uses three relational tables.

### Users

| Field | Purpose |
|---|---|
| id | Primary key |
| name | User display name |
| email | Unique login identifier |
| password_hash | Argon2 password hash |
| role | Requester or Agent |

### Service Requests

| Field | Purpose |
|---|---|
| id | Primary key |
| request_number | Unique human-readable request identifier |
| title | Request title |
| description | Request description |
| category | Request category |
| priority | Request priority |
| state | Current lifecycle state |
| requester_id | Required foreign key to Users |
| assigned_agent_id | Nullable foreign key to Users |
| created_at | Creation timestamp |
| updated_at | Last modification timestamp |

### Request History

| Field | Purpose |
|---|---|
| id | Primary key |
| request_id | Foreign key to Service Requests |
| changed_by_id | Foreign key to Users |
| previous_state | State before transition |
| new_state | State after transition |
| note | Optional or conditionally required transition note |
| created_at | Transition timestamp |

### Relationships

- One user can submit multiple service requests.
- One agent can be assigned multiple service requests.
- Each service request has exactly one requester.
- Each service request has zero or one assigned agent.
- One service request can have multiple history records.
- Each history record identifies the user who performed the transition.

### Database Design Decisions

- Requesters and agents share a Users table because they have common authentication and identity attributes.
- Assignment is nullable because requests can exist before an agent takes responsibility.
- History is stored separately to preserve a normalized one-to-many relationship.
- Foreign key constraints maintain referential integrity.
- Enumerated fields use application-level enums and database constraints.
- Alembic manages database schema versioning.
- SQLite foreign key enforcement is enabled for application connections.
- Demo accounts are created using an idempotent seed script.

## 6. Authentication and Security

### Authentication Flow

1. The client retrieves a CSRF token.
2. The user submits their email, password and CSRF token.
3. The backend validates the CSRF token.
4. The user is retrieved by email.
5. The submitted password is verified against the stored Argon2 hash.
6. Upon successful authentication, previous session data is cleared.
7. The authenticated user's ID is stored in the session.
8. A new CSRF token is generated.
9. SessionMiddleware provides a signed session cookie.
10. Subsequent authenticated requests retrieve the user from the database using the session user ID.

### Security Controls

- Argon2 password hashing.
- Signed, HttpOnly session cookies.
- SameSite=Lax cookie configuration.
- Configured session maximum age of one hour.
- CSRF validation for state-changing operations.
- CSRF token rotation after successful login.
- Server-side role-based authorization.
- Server-side record-level authorization.
- Deny-by-default permission checks.
- Explicit input schema restrictions.
- Parameterized ORM queries.
- Restricted response schemas that exclude password hashes.
- Environment-based secret management.

Session cookies are signed rather than encrypted. HTTPS-only cookies are disabled for local HTTP development and should be enabled in production.

### Authorization Matrix

| Operation | Requester | Agent |
|---|---|---|
| Create request | Yes | No |
| List requests | Own only | All |
| View request | Own only | All |
| View history | Own only | All |
| Search requests | Own only | All |
| Filter by priority | Own only | All |
| Filter by state | No | Yes |
| Request category/priority suggestions | Authenticated requester with valid CSRF | No |
| Self-assign request | No | Yes |
| Work request through lifecycle | Restricted | Yes |
| Close resolved request | Own only | Yes |
| Reopen resolved request | Own only | No |

Frontend restrictions are supplementary usability controls. Authorization is enforced independently by the backend.

## 7. Request Lifecycle

| Current State | Next State | Authorized Role | Condition |
|---|---|---|---|
| New | In Progress | Agent | Automatically assign acting agent if unassigned |
| In Progress | On Hold | Agent | Hold reason required |
| On Hold | In Progress | Agent | None |
| In Progress | Resolved | Agent | Resolution notes required |
| Resolved | Closed | Requester (own) or Agent | Issue confirmed fixed |
| Resolved | In Progress | Requester (own) | Reopen reason required |
| Closed | None | None | Terminal state |

Lifecycle rules are centralized in `app/services/lifecycle.py`.

A dictionary defines allowed state transitions and associated roles. A separate dictionary defines transitions requiring mandatory notes.

The frontend requires explicit confirmation before submitting a closure action and displays a validation message when confirmation is missing. The backend independently enforces permitted roles and state transitions.

## 8. Assignment Logic

The application supports two assignment mechanisms:

**Automatic assignment**

When an agent moves an unassigned request from New to In Progress, the request becomes assigned to that agent.

**Explicit assignment**

An agent may assign an unassigned request to themselves without changing its lifecycle state.

Repeated self-assignment by the same agent is idempotent. Attempting to take a request already assigned to another agent returns HTTP 409 Conflict.

Closed requests cannot be assigned or transitioned.

## 9. History and Transaction Management

Every successful state transition records:

- Request identifier.
- User performing the transition.
- Previous state.
- New state.
- Associated note.
- Transition timestamp.

The request state update and corresponding history insertion occur within the same database transaction.

If either operation fails before commit, the transaction is rolled back. This supports atomicity and consistency between the current request state and its audit history.

Assignment alone does not create a state-change history record.

## 10. REST API Design

### Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /csrf-token | Retrieve session CSRF token |
| POST | /login | Authenticate user |
| GET | /me | Retrieve current user |
| POST | /logout | Clear session |

### Service Request Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/requests | List authorized requests |
| POST | /api/requests | Create request |
| POST | /api/requests/suggest | Optional category and priority suggestions |
| GET | /api/requests/{request_id} | View request |
| PATCH | /api/requests/{request_id}/state | Change request state |
| PATCH | /api/requests/{request_id}/assign | Agent self-assignment |
| GET | /api/requests/{request_id}/history | Retrieve request history |

### Supporting Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Initial application entry point |
| GET | /health | Application liveness |
| GET | /docs | Interactive Swagger documentation |
| GET | /openapi.json | Generated OpenAPI specification |

### Request List Parameters

- `state`: Agent-only state filtering.
- `priority`: Priority filtering.
- `search`: Case-insensitive title or request-number search.

Search and filters are applied within the user's authorized record scope.

### HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful operation |
| 201 | Request successfully created |
| 400 | Invalid lifecycle transition or missing required transition note |
| 401 | Invalid credentials or unauthenticated request |
| 403 | Unauthorized action or invalid CSRF token |
| 404 | Request not found |
| 409 | Assignment conflict |
| 422 | Input schema validation failure |
| 500 | Unexpected database or server failure |
| 503 | Optional Smart Request Assistant initialization failure |

Authentication form submissions include the CSRF token as a form field. JSON-based state-changing request endpoints receive the token through the `X-CSRF-Token` header.

`POST /api/requests/suggest` is registered before the dynamic `/{request_id}` route. Requester authentication uses the existing database-backed dependency to retrieve the current user, and the route enforces CSRF validation and request title/description length limits. The recommendation service does not persist submitted text or recommendation results and does not create or modify request records. It returns nullable category and priority suggestions with explanations; similarity is available in the API response but is not displayed in the frontend.

## 11. Input Validation and Serialization

Pydantic schemas define the API's input and output contracts.

### Request Creation Validation

- Title: required, maximum 200 characters.
- Description: required, maximum 5,000 characters.
- Category: one of the five permitted categories.
- Priority: Low, Medium or High.
- Leading and trailing whitespace is removed.
- Unexpected input fields are rejected.

Request identifiers, initial state, requester identity, assignment and timestamps are controlled by the backend.

### State Update Validation

- Target state must be a valid state enum.
- Notes are limited to 2,000 characters.
- Notes are conditionally mandatory according to lifecycle rules.

### Response Serialization

Nested user summaries expose user IDs and display names without exposing email addresses or password hashes in request and history responses.

SQLAlchemy relationships provide access to associated requester, assigned agent and history actor objects.

## 12. Performance and Error Handling

### Query Optimization

Joined eager loading has been added to request listing, individual request retrieval and history retrieval to reduce additional relationship-loading queries.

Search uses case-insensitive substring matching with wildcard escaping.

Requests are returned newest first. History is returned chronologically.

### Error Handling

Database transaction failures trigger rollback where applicable.

A centralized SQLAlchemy exception handler returns a generic HTTP 500 JSON response and logs the exception type without exposing database exception details to the client.

The final 39-test suite provides regression evidence for covered workflows, but does not specifically measure query counts or simulate every database failure mode.

## 13. Frontend Design

**Status: Implemented; manual API and browser checks completed alongside automated testing**

### Pages and Responsibilities

| Page | Responsibilities |
|---|---|
| Login | Email and password authentication, validation feedback and session establishment |
| Dashboard | Authorized request list, summary counts, search and priority filtering; state filtering for agents |
| Create request | Requester-only submission of title, description, category and priority, with validation feedback |
| Request details | Request metadata, assignment, permitted lifecycle actions, transition notes and state history |

### Integration and Interaction

- Jinja2 templates, HTML, CSS and Bootstrap provide the interface; JavaScript handles interactive operations and API integration.
- Session cookies maintain authenticated browser requests. CSRF tokens are included in state-changing submissions using the existing backend contract.
- The interface displays available actions according to the current role and request state. Backend authorization and lifecycle validation remain authoritative.
- Successful mutations refresh the displayed request state, assignment and history.
- Missing mandatory notes and missing closure confirmation produce visible validation messages.
- Unauthorized and nonexistent requests display user-friendly messages without displaying protected request data.

### Usability Enhancements

- Dashboard summary cards show counts by lifecycle state within the authorized request scope.
- The requester dashboard omits operational status distribution to keep the view focused on personal requests; the agent dashboard retains a labeled status distribution based on authorized request counts.
- A shared navy two-tier application header provides headset branding, active-page navigation, role-appropriate destinations and a user profile/logout menu.
- Typography, spacing and visual hierarchy were refined across the interface; tables use page-level scrolling and responsive horizontal scrolling where needed.
- Search by request number or title and priority filtering supplement agent state filtering.
- State and priority badges distinguish request status and urgency.
- The request-detail Actions card has consistent 20px internal padding, spacing between content and controls, and aligned assignment/lifecycle buttons that wrap on narrow screens.
- A chronological history timeline displays previous and new states, actor names, timestamps and notes.
- Request and history timestamps are displayed with Eastern time labels.
- A character counter communicates the 2,000-character transition-note limit.

### Smart Request Assistant Interaction

- Automatic suggestions are enabled by default and can be disabled with a labeled checkbox.
- The browser waits approximately one second after typing stops; it sends a suggestion request only when the title is nonempty and the description has at least 30 non-whitespace characters.
- Category and priority are applied independently only when the corresponding field has not been manually edited. Manual-edit protection persists even if the user clears that field and later re-enables suggestions.
- Changing request text invalidates in-flight results and clears only assistant-populated values. Unchanged successful inputs are not sent again; failed requests are not retried automatically for the same unchanged input.
- Field-level helper messages identify suggestions and explain them; abstentions are stated in text. The user can freely change values and must explicitly submit the request.

The interface uses accessibility-oriented patterns such as semantic labels, visible focus treatment, input/error associations and live announcements. Manual accessibility-related checks have been limited to visual inspection and interaction feedback; complete keyboard-only, screen-reader, zoom/reflow and formal accessibility checks have not been completed. No WCAG or AODA compliance claim is made. The frontend supplements, and does not replace, server-side authorization or business rules.

## 14. Testing Strategy

### Manual Testing

I manually checked the REST API for:

- Authentication and logout.
- Invalid credentials.
- Unauthenticated access.
- CSRF validation and rotation.
- Request creation and retrieval.
- Record-level authorization.
- State filtering.
- Valid and invalid lifecycle transitions.
- Mandatory transition notes.
- Automatic and explicit assignment.
- Requester reopening and closure.
- Closed-state restrictions.
- History retrieval.
- Nested user display names.
- Search and priority filtering.

### Browser Testing and User Acceptance

I visually inspected the login page at desktop size and manually exercised requester and agent browser workflows, including request creation, request details, lifecycle actions and history. User-acceptance testing exposed missing visible messages for mandatory hold/resolution notes and assistant recommendations; I corrected the feedback and retested the affected interactions. Later testing identified the campus Wi-Fi/coursework priority case and requested clearer assistant presentation, leading to targeted implementation changes and regression tests.

I manually verified invalid request creation in the browser: required fields were validated and an incomplete request could not be submitted. This browser verification is distinct from the automated API test for invalid request creation.

I also checked direct navigation to another requester's request and API/history endpoints, not-found behavior, logout, and requester/agent lifecycle workflows. These were manual checks rather than browser automation. Full responsive, keyboard-only, screen-reader and zoom/reflow checks remain outstanding.

I manually verified a Smart Request Assistant case titled “Campus account access is unavailable,” describing several students unable to access their campus accounts. It recommended **Account & Access** and **High** because multiple students were affected.

### Automated Testing

**Final result: 39 passed, 0 failed, 1 existing warning in 5.15 seconds (December 7, 2026).**

Run from the repository root with the virtual environment activated:

```powershell
python -m pytest -v
```

| Scenario | Expected behavior | Result |
|---|---|---|
| Valid login | Authentication succeeds | Passed |
| Invalid credentials | HTTP 401 | Passed |
| Unauthenticated request access | HTTP 401 | Passed |
| Agent starts a new request | Valid transition and automatic assignment | Passed |
| Agent attempts New to Resolved | Invalid transition rejected | Passed |
| Requester views another requester's request | Access denied | Passed |
| Valid request creation | HTTP 201 | Passed |
| Invalid request creation | HTTP 422 | Passed |
| Resolution without notes | HTTP 400 | Passed |
| Hold without reason | HTTP 400 | Passed |
| Mutation without valid CSRF token | HTTP 403 | Passed |
| Successful state transition | Complete history record created | Passed |
| Category examples and abstention | Expected category or no recommendation | Passed |
| Impact-based priority rules and abstention | Expected guidance or no recommendation | Passed |
| Suggestion endpoint authentication, role and CSRF | Requester allowed; unauthorized/invalid requests rejected | Passed |
| Suggestion request persistence | No service-request record created | Passed |
| Optional assistant initialization failure | Suggestion endpoint unavailable; health endpoint remains available | Passed |
| Reported Wi-Fi/coursework example | Network and Medium recommendations | Passed |

All three mandatory automated testing scenarios are covered.

### Test Architecture

- `tests/conftest.py` defines shared fixtures and authentication helpers.
- `tests/test_auth.py` covers authentication and unauthenticated access.
- `tests/test_requests.py` covers request operations, lifecycle rules, record-level authorization, CSRF and history.
- `tests/test_request_assistant.py` covers category scoring/abstention, impact guidance, endpoint security, service failure, no database writes and frontend markup.
- Each test uses a temporary SQLite database with foreign keys enabled and fictional test records.
- The FastAPI database dependency is overridden to use the isolated test database. Dependency overrides are cleared and the test engine disposed during cleanup.
- FastAPI TestClient exercises the real login flow, retains session cookies and retrieves the rotated CSRF token after login. JSON mutations include the CSRF header.
- The test setup is designed not to modify the development database. It creates tables from ORM metadata rather than testing the Alembic migration sequence.

`python -m pip check` returned “No broken requirements found.” The test run emitted one existing `StarletteDeprecationWarning` because Starlette's `TestClient` uses `httpx`; the warning suggests `httpx2`. It did not prevent the tests from passing. The suite is API/service and static-markup coverage, not automated browser testing, concurrent-update testing or every possible failure path.

## 15. Assumptions and Design Decisions

- The application uses seeded fictional users instead of real institutional authentication.
- Only requesters create service requests.
- Agents can view and work requests across the system.
- Existing assignments are not automatically overwritten.
- Reassignment between agents is outside the current scope.
- Closing a resolved request represents confirmation that the issue is fixed.
- State filtering is restricted to agents.
- Search and priority filtering are available within each user's authorized scope.
- FastAPI's default schema validation responses use HTTP 422.
- Request numbers use a shortened UUID with a database uniqueness constraint.
- Timestamps are generated in UTC and displayed in the interface with Eastern time labels.
- The application is intended for local demonstration rather than production deployment.

## 16. Known Limitations and Future Improvements

- The assistant uses a small fictional dataset of 60 examples and phrase-based priority rules; neither has production-level accuracy validation.
- Priority rules have limited understanding of natural-language context, negation, mixed effects and phrasing outside their explicit patterns. Category similarity is not a calibrated probability.
- A field manually edited by the requester remains protected from automatic suggestions even if it is cleared and suggestions are later re-enabled.
- The current Starlette/HTTPX integration emits a deprecation warning in the test run; `pip check` is clean, but the warning remains.
- A complete keyboard-only, screen-reader, zoom/reflow and formal accessibility evaluation has not been performed. The interface is accessibility-oriented but is not claimed to comply with WCAG or AODA.
- A fresh-clone installation has not been independently verified.
- Explicit concurrency control for simultaneous request updates.
- Atomic conditional assignment to prevent assignment races.
- Production HTTPS and secure cookie configuration.
- Server-side session revocation.
- Login rate limiting.
- Request-number collision retry.
- Pagination and database indexing for larger datasets.
- Production database support.
- More comprehensive monitoring and logging.
- Explicit timezone handling for SQLite timestamp storage.
- Broader automated and end-to-end test coverage.
- Evaluate recommendations against a larger, representative, privacy-reviewed dataset, including recommendation quality, false suggestions and abstentions, before considering production use.

## 17. AI-Assisted Development and Verification

I used ChatGPT and GitHub Copilot as engineering tools throughout the project. Both assisted with code generation. I analyzed the assignment requirements, made architectural and scope decisions, directed implementation, evaluated usability, manually tested workflows and requested iterative refinements based on test results and user feedback.

I used ChatGPT to explore requirements and architecture and assist with backend implementation, including the Smart Request Assistant's TF-IDF category classification workflow and impact-based priority rules. I used GitHub Copilot to assist with frontend implementation, API integration, visual refinements, validation feedback, debugging and regression-test generation. Both tools also supported technical explanations, learning and documentation, with overlapping contributions during debugging, test design and iterative feature refinement.

I selected a layered FastAPI architecture and intentionally kept the Smart Request Assistant local, optional and non-persistent. I defined the feature's boundaries, reviewed and integrated AI-generated code, and verified application behavior through automated tests and manual API and browser checks. Manual testing and user feedback led to refinements in lifecycle validation feedback, the assistant workflow and priority guidance.

The latest automated test run on December 7, 2026, completed with **39 tests passed and one existing deprecation warning in 5.15 seconds**. Running `python -m pip check` identified no broken dependencies. JavaScript syntax, template rendering and documentation formatting checks also passed.

Manual accessibility evaluation was limited to visual inspection and interaction feedback. Comprehensive keyboard navigation, screen-reader compatibility, zoom and reflow testing, and formal WCAG/AODA compliance assessment remain outstanding.

## 18. Revision History

| Version | Date | Changes |
|---|---|---|
| 0.1 | December 3, 2026 | Initial requirements, architecture, database design and implementation plan |
| 0.2 | December 4, 2026 | Authentication, authorization, REST endpoints, lifecycle, assignment and history |
| 0.3 | December 5, 2026 | Consolidated design, nested user responses, search, priority filtering, query optimization, error handling and requirements review |
| 0.4 | December 5, 2026 | Frontend integration, validation feedback, manual workflow and security verification, automated API tests and updated AI usage |
| 0.5 | December 5, 2026 | Smart Request Assistant architecture, frontend refinements, final test results, accessibility limitations and requirements traceability |
| 0.6 | December 6, 2026 | Editorial consistency review; clarified optional assistant endpoint database authentication and non-persistence, and recorded the manually verified account-access scenario |
| 1.0 | December 7, 2026 | Final UI refinements, browser validation verification, updated regression test results and documentation finalization |
