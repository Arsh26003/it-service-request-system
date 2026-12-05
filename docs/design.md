# Campus IT Service Request Tracker — Technical Design

**Version:** 0.3  
**Last updated:** December 5, 2026  
**Status:** Backend implemented; frontend and automated testing pending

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

Real single sign-on, external integrations and production deployment are outside the current project scope.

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
| Jinja2, HTML, CSS and Bootstrap | Planned frontend |
| JavaScript | Planned frontend interactions |
| Pytest and HTTPX | Planned automated testing |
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

Provides login, request listing, request creation and request detail interfaces. Frontend implementation is pending.

**API layer**

Handles HTTP requests, input validation, dependency resolution and response serialization.

**Service layer**

Contains authentication, authorization, lifecycle validation, request management and transaction logic.

**Persistence layer**

Defines database models, relationships, constraints and database session management.

**Configuration layer**

Loads environment-specific settings without embedding actual secrets in source code.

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
│   │   └── requests.py
│   └── services/
│       ├── __init__.py
│       ├── auth.py
│       ├── lifecycle.py
│       ├── permissions.py
│       └── requests.py
├── migrations/
├── docs/
│   ├── design.md
│   └── requirements.md
├── alembic.ini
├── requirements.txt
├── .env.example
└── .gitignore
```

Frontend templates, static assets, automated tests and README documentation will be added during subsequent implementation stages.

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

The planned frontend will explicitly communicate the confirmation associated with closing a resolved request.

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

Authentication form submissions include the CSRF token as a form field. JSON-based state-changing request endpoints receive the token through the `X-CSRF-Token` header.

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

The latest query optimization and exception-handler changes require regression verification.

## 13. Frontend Design

**Status: Planned**

The frontend will provide four primary pages:

1. Login.
2. Request dashboard.
3. Create request.
4. Request details.

The interface will include role-appropriate controls, clear validation feedback, assignment actions, lifecycle transitions, mandatory notes and request history.

Optional usability enhancements include dashboard summary cards, status badges and responsive layouts.

The frontend will reuse existing backend functionality rather than duplicate business logic.

## 14. Testing Strategy

### Manual Testing

Successful manual testing has been reported for:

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

### Automated Testing

Automated testing is pending.

The minimum required tests are:

- A valid state transition succeeds.
- An invalid state transition is rejected.
- A requester cannot view another requester's request.

Additional tests will cover authentication, CSRF, input validation, assignment, history and authorization.

Tests will use an isolated database to avoid modifying application demo data.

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
- Timestamps are generated in UTC.
- The application is intended for local demonstration rather than production deployment.

## 16. Known Limitations and Future Improvements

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

## 17. AI-Assisted Development

ChatGPT has been used during requirements analysis, architectural planning, implementation guidance, code generation, debugging, code review and technical documentation.

AI assistance included generation of substantial portions of the backend implementation. Generated code was integrated into the project and reviewed through code walkthroughs and manual execution.

The developer has reviewed authentication, authorization, database design, dependency injection, validation, lifecycle rules, assignment and transaction management.

Automated verification remains pending. The final README will document all AI tools used, their specific contributions and the verification or modifications performed.

## 18. Revision History

| Version | Date | Changes |
|---|---|---|
| 0.1 | December 3, 2026 | Initial requirements, architecture, database design and implementation plan |
| 0.2 | December 4, 2026 | Authentication, authorization, REST endpoints, lifecycle, assignment and history |
| 0.3 | December 5, 2026 | Consolidated design, nested user responses, search, priority filtering, query optimization, error handling and requirements review |
