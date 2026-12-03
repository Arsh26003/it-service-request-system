# IT Service Request Management System
## Software Design Document

**Version:** 0.1  
**Date:** December 3, 2026  
**Project:** UTSC Application Developer Technical Assignment  
**Status:** Initial architectural design — implementation pending

## 1. Project Overview

The application is a lightweight IT service request management system that allows campus users to submit and track service requests and IT agents to manage requests through a predefined lifecycle.

### Objectives

- Provide a simple, user-friendly interface.
- Implement secure authentication and authorization.
- Enforce business rules at the backend.
- Maintain an auditable history of state transitions.
- Expose RESTful JSON endpoints.
- Demonstrate maintainable, testable application architecture.

## 2. Functional Requirements

| ID | Requirement | Implementation status |
|---|---|---|
| R01 | Authentication with requester and agent roles | Pending |
| R02 | Request creation and server-side validation | Pending |
| R03 | Request listing, visibility and filtering | Pending |
| R04 | Agent assignment and lifecycle management | Pending |
| R05 | Server-side state transition enforcement | Pending |
| R06 | State change history and audit trail | Pending |
| R07 | REST API and documentation | Pending |
| R08 | Relational database and seed data | Pending |
| R09 | Automated tests | Pending |
| R10 | README and technical documentation | Pending |

## 3. Non-Functional Design Goals

- Security: enforce authentication and authorization on the server.
- Maintainability: separate presentation, business logic and data access responsibilities.
- Data integrity: enforce relational constraints and transactional updates.
- Usability: provide clear validation messages and intuitive navigation.
- Testability: make business rules independently testable.
- Reproducibility: provide straightforward local installation and seeded demo accounts.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Programming language | Python |
| Backend framework | FastAPI |
| Template engine | Jinja2 |
| Frontend | HTML, CSS, Bootstrap |
| Client-side interaction | Vanilla JavaScript where necessary |
| Database | SQLite |
| ORM | SQLAlchemy |
| Validation | Pydantic |
| Automated testing | Pytest and FastAPI TestClient |
| API documentation | Swagger UI / OpenAPI |
| Version control | Git and GitHub |
| Development environment | VS Code |

### Technology Selection Rationale

**FastAPI:** Provides REST API development, request validation, dependency injection and automatic API documentation.

**Jinja2:** Enables reusable server-rendered HTML templates without introducing the complexity of a separate frontend application.

**SQLite:** Provides a lightweight relational database suitable for the assignment's scope and local demonstration.

**SQLAlchemy:** Provides ORM capabilities, relationship management and transaction handling.

**Bootstrap:** Supports consistent and responsive interface development without extensive custom CSS.

## 5. Application Architecture

The application will use a layered monolithic architecture.

Browser / API Client  
↓  
FastAPI Routes and Controllers  
↓  
Authentication and Authorization  
↓  
Business Logic / Service Layer  
↓  
SQLAlchemy ORM  
↓  
SQLite Database

Jinja2 templates will handle HTML presentation. JSON API routes will expose programmatic access to application functionality.

The HTML and API routes should reuse shared business logic rather than implementing separate versions of the same rules.

### Architectural Rationale

A monolithic architecture is appropriate because the application has a limited scope, a small number of entities and no requirement for independently deployed services.

Microservices and separate frontend deployments would introduce unnecessary complexity.

## 6. Database Design

### 6.1 Users Table

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| name | String | NOT NULL |
| email | String | UNIQUE, NOT NULL |
| password_hash | String | NOT NULL |
| role | Enum-backed string | NOT NULL, CHECK |

Allowed roles: Requester, Agent.

### 6.2 Service Requests Table

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| request_number | String | UNIQUE, NOT NULL |
| title | String | NOT NULL |
| description | Text | NOT NULL |
| category | Enum-backed string | NOT NULL, CHECK |
| priority | Enum-backed string | NOT NULL, CHECK |
| state | Enum-backed string | NOT NULL, CHECK, default New |
| requester_id | Integer | Foreign key, NOT NULL |
| assigned_agent_id | Integer | Foreign key, nullable |
| created_at | DateTime | NOT NULL |
| updated_at | DateTime | NOT NULL |

Categories: Hardware, Software, Account & Access, Network, Other.

Priorities: Low, Medium, High.

States: New, In Progress, On Hold, Resolved, Closed.

### 6.3 Request History Table

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| request_id | Integer | Foreign key, NOT NULL |
| changed_by_id | Integer | Foreign key, NOT NULL |
| previous_state | Enum-backed string | NOT NULL, CHECK |
| new_state | Enum-backed string | NOT NULL, CHECK |
| note | Text | Nullable |
| created_at | DateTime | NOT NULL |

Notes become mandatory for specific state transitions through business rule validation.

### 6.4 Entity Relationships

- One user can submit many service requests.
- Each service request belongs to exactly one requester.
- One agent can be assigned many service requests.
- Each service request can have zero or one assigned agent.
- One service request can have many history records.
- One user can perform many recorded state changes.

### 6.5 Database Design Decisions

**Single Users table:** Requesters and agents share common authentication attributes. A role column avoids unnecessary duplication.

**No junction table:** The current relationships are one-to-many rather than many-to-many.

**Nullable assigned_agent_id:** Newly created requests may remain unassigned until an agent takes ownership.

**Separate history table:** Historical state changes are preserved without duplicating the complete ticket record.

**Actor identification:** History records reference the user who performed the action rather than simply the assigned agent.

**Enums and database constraints:** The allowed role, category, priority and state definitions are fixed. Separate configurable lookup tables are unnecessary for the current scope.

SQLite does not provide native enums. Python enums and database CHECK constraints will be used.

**Transactional updates:** State changes and corresponding history records must be committed together. If either operation fails, the transaction must roll back.

## 7. Business Rules

### 7.1 Request Lifecycle

| Current state | Next state | Authorized role | Additional condition |
|---|---|---|---|
| New | In Progress | Agent | Assign acting agent if unassigned |
| In Progress | On Hold | Agent | Hold reason required |
| On Hold | In Progress | Agent | None |
| In Progress | Resolved | Agent | Resolution notes required |
| Resolved | Closed | Owner or Agent | Requester confirms issue is fixed |
| Resolved | In Progress | Owner | Reopen reason required |
| Closed | None | None | Final state |

All other transitions must be rejected.

### 7.2 Authorization

Requesters can create requests, access their own requests and perform permitted requester-specific state transitions.

Agents can view all requests, filter requests by state, assign requests to themselves and perform permitted agent-specific state transitions.

Authorization must be enforced on the server regardless of which controls are visible in the user interface.

## 8. REST API Design

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/tickets | List accessible requests |
| GET | /api/tickets/{id} | Retrieve request details |
| POST | /api/tickets | Create a request |
| PATCH | /api/tickets/{id}/state | Change request state |
| PATCH | /api/tickets/{id}/assign | Agent self-assignment |
| GET | /api/tickets/{id}/history | Retrieve state history |

The assignment and history endpoints are proposed additional design choices.

### 8.1 Dedicated State Endpoint

A dedicated state endpoint separates lifecycle management from general ticket modification.

Responsibilities include authentication, authorization, lifecycle validation, note validation, assignment where applicable, transactional updates and history recording.

### 8.2 HTTP Status Codes

| Code | Meaning in this application |
|---|---|
| 200 | Successful retrieval or update |
| 201 | Request successfully created |
| 400 | Invalid lifecycle transition or business validation failure |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 422 | FastAPI request schema validation failure |

Using 400 for invalid lifecycle transitions is a project convention. A 409 Conflict response is another reasonable design option.

## 9. Security Design

Proposed authentication implementation:

- Signed cookie-based sessions.
- Store only the user identifier and necessary session metadata.
- Retrieve the user's current role from the database.
- Hash passwords using Argon2.
- Implement CSRF protection for state-changing browser requests.
- Clear the session on logout.
- Configure session secrets through environment variables.
- Use fictional demo accounts and data.
- Prevent password hashes and sensitive configuration from appearing in API responses.

Authentication implementation details remain subject to confirmation during development.

## 10. Testing Strategy

### Mandatory Automated Tests

- Valid state transition succeeds.
- Invalid state transition is rejected.
- Requester cannot access another requester's ticket.

### Proposed Additional Tests

- Unauthenticated API access.
- Request creation validation.
- Agent self-assignment.
- Automatic assignment during New to In Progress.
- Required hold, resolution and reopen notes.
- Unauthorized state transitions.
- Closed-state restrictions.
- History record creation.
- Transaction rollback when history insertion fails.

## 11. Scope Management

The initial implementation will prioritize mandatory requirements.

Features outside the current scope include real university SSO, user registration, file attachments, email notifications, configurable workflows, analytics dashboards and cloud deployment.

## 12. Development Roadmap

| Date | Target |
|---|---|
| December 3 | Project setup, database foundation and seed data |
| December 4 | Authentication, request creation and access control |
| December 5 | Assignment, lifecycle, history and interface completion |
| December 6 | Testing, bug fixes and README |
| December 7 | Presentation, demonstration and rehearsal |
| December 8 | Submission buffer |

## 13. Pending Design Decisions

- Final project folder structure.
- Authentication implementation details.
- CSRF protection approach.
- Database migration or schema initialization strategy.
- Request numbering format.
- Input length limits.
- Timestamp and timezone handling.
- Assignment restrictions and edge cases.
- API request and response schemas.
- SQLite foreign key enforcement.
- Concurrent state transition handling.

## 14. AI Assistance and Verification

ChatGPT assisted with assignment analysis, architectural discussions, comparison of design alternatives, API design recommendations and preparation of this document.

The candidate independently reasoned through database normalization, nullable assignment relationships, transaction atomicity, enum selection and HTTP method selection during guided discussions.

No application code has been generated or implemented as of this version.

All proposed designs must be reviewed against the original assignment and verified during implementation and testing.

## 15. Revision History

| Version | Date | Changes |
|---|---|---|
| 0.1 | December 3, 2026 | Initial requirements, architecture, database and API design |

**Reference:** UTSC Application Developer Technical Assignment, pages 1–4.