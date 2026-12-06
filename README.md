# Campus IT Service Request Tracker

## 1. Overview

The Campus IT Service Request Tracker is a web application that enables campus users to submit IT service requests and IT support agents to manage those requests through a defined lifecycle.

The application was developed as part of the Application Developer technical assignment for Information & Instructional Technology Services (IITS), University of Toronto Scarborough.

The implementation emphasizes security, maintainability, data integrity, separation of concerns and usability.

## 2. Features

### Requester

- Sign in using a seeded demo account.
- Submit IT service requests.
- View and track personal requests.
- Search requests by title or request number.
- Filter requests by priority.
- View request details and state-change history.
- Reopen resolved requests with a reason.
- Confirm resolution and close requests.

### Agent

- View all service requests.
- Search and filter requests by state and priority.
- Assign requests to themselves.
- Manage requests through permitted lifecycle transitions.
- Provide hold reasons and resolution notes.
- Close resolved requests.
- Review request history.

### Additional Features

- Dashboard summary cards.
- State and priority badges.
- Chronological history timeline.
- User-friendly validation and authorization messages.
- Automatic assignment when an agent starts an unassigned request.
- Interactive REST API documentation.
- Automated API integration tests.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Application development |
| FastAPI | Web framework and REST API |
| SQLAlchemy | Object-relational mapping |
| SQLite | Relational database |
| Alembic | Database migrations |
| Pydantic | Input validation and response serialization |
| Jinja2 | HTML templating |
| HTML, CSS and Bootstrap | User interface |
| JavaScript | Frontend interactions and API integration |
| Starlette SessionMiddleware | Session management |
| Argon2 | Password hashing |
| Pytest and HTTPX | Automated API integration testing |
| Uvicorn | Application server |
| Git and GitHub | Version control |

## 4. Installation and Setup

### Prerequisites

- Python 3.12
- Git
- A modern web browser

### Step 1: Clone the repository

Copy the repository URL from GitHub and run:

```bash
git clone <https://github.com/Arsh26003/it-service-request-system.git>
cd it-service-request-system
```

### Step 2: Create a virtual environment

```bash
python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS/Linux:**

```bash
source .venv/bin/activate
```

### Step 3: Install dependencies

```bash
python -m pip install -r requirements.txt
```

### Step 4: Configure environment variables

Create a `.env` file by copying `.env.example`.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Generate a secret key:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Update `.env` with the generated key:

```env
DATABASE_URL=sqlite:///./service_requests.db
SECRET_KEY=your_generated_secret_key
```

Replace `your_generated_secret_key` with the generated value.

The `.env` file is excluded from version control. Do not commit actual secret keys or production credentials.

### Step 5: Initialize the database

Apply the database migrations:

```bash
python -m alembic upgrade head
```

Create the fictional demo users:

```bash
python -m app.seed
```

The seed script is idempotent and can be executed again without creating duplicate users.

### Step 6: Start the application

```bash
python -m uvicorn app.main:app --reload
```

Open the application in your browser:

- Application: http://127.0.0.1:8000
- Swagger UI: http://127.0.0.1:8000/docs
- OpenAPI specification: http://127.0.0.1:8000/openapi.json
- Health endpoint: http://127.0.0.1:8000/health

## 5. Demo Accounts

The following fictional accounts are created by the seed script.

| Name | Role | Email | Password |
|---|---|---|---|
| Alex Morgan | Requester | requester1@example.com | DemoRequester1! |
| Jordan Lee | Requester | requester2@example.com | DemoRequester2! |
| Taylor Smith | Agent | agent@example.com | DemoAgent1! |

These credentials are intended exclusively for local demonstration and testing. No real University of Toronto accounts or institutional data are used.

Passwords are stored in the database as Argon2 hashes.

## 6. Application Architecture

The application follows a layered monolithic architecture.

```text
Browser / User Interface
           |
           v
FastAPI Routes and REST API
           |
           v
Authentication and Authorization
           |
           v
Business Logic / Service Layer
           |
           v
SQLAlchemy ORM
           |
           v
SQLite Database
```

### Architectural Layers

- **Presentation:** Jinja2 templates, Bootstrap and JavaScript provide the user interface and communicate with the backend.
- **API:** FastAPI routers handle HTTP requests, validation, dependency resolution and response serialization.
- **Security:** Authentication dependencies, role checks, record-level permissions and CSRF validation protect application operations.
- **Service:** Business logic manages requests, assignments, lifecycle transitions and history.
- **Persistence:** SQLAlchemy models and database sessions manage relational data.
- **Configuration:** Environment variables provide database and session configuration.

Business rules are enforced by the backend rather than relying solely on frontend restrictions.

For additional technical details, see [Technical Design](docs/design.md).

## 7. Database Design

The application uses three relational tables.

| Table | Purpose |
|---|---|
| users | User identity, authentication and roles |
| service_requests | Request information, ownership, assignment and current state |
| request_history | Historical state transitions, actors, timestamps and notes |

Each service request belongs to one requester and may be assigned to one agent. Each request may have multiple history records.

Database integrity is supported through primary keys, foreign keys, uniqueness constraints and enumerated field constraints.

State changes and corresponding history records are committed within the same database transaction. If either operation fails before commit, the transaction is rolled back.

Alembic manages database schema migrations.

## 8. Request Lifecycle

| Current State | Next State | Authorized Role | Condition |
|---|---|---|---|
| New | In Progress | Agent | Automatically assign acting agent if unassigned |
| In Progress | On Hold | Agent | Hold reason required |
| On Hold | In Progress | Agent | None |
| In Progress | Resolved | Agent | Resolution notes required |
| Resolved | Closed | Requester (own request) or Agent | Issue confirmed resolved |
| Resolved | In Progress | Requester (own request) | Reopen reason required |
| Closed | None | None | Terminal state |

All lifecycle transitions are validated on the server.

The user interface displays actions appropriate to the authenticated user's role and the current request state. Closing a resolved request through the interface requires explicit confirmation.

## 9. Security and Authorization

The application implements the following security controls:

- Argon2 password hashing.
- Signed, HttpOnly session cookies.
- SameSite=Lax cookie configuration.
- Configured session maximum age of one hour.
- CSRF protection for state-changing operations.
- CSRF token rotation following successful authentication.
- Role-based and record-level authorization.
- Server-side input validation.
- Parameterized database queries through SQLAlchemy.
- Response schemas that exclude password hashes.
- Environment-based secret management.

Requesters can access only their own service requests and associated history. Agents can access all requests.

Authorization is enforced at the API level, including when a client attempts to access another user's request directly by its identifier.

The application is configured for local HTTP development. Production deployment would require HTTPS and secure cookie configuration.

## 10. REST API Reference

The REST API is available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation is available through `/docs`, with the generated OpenAPI specification available at `/openapi.json`.

### Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/csrf-token` | Retrieve the session CSRF token |
| POST | `/login` | Authenticate using email and password |
| GET | `/me` | Retrieve authenticated user information |
| POST | `/logout` | Clear the authenticated session |

Login accepts form fields named `email`, `password` and `csrf_token`.

Logout accepts the CSRF token as a form field.

### Service Request Endpoints

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/requests` | List authorized requests | Requester, Agent |
| POST | `/api/requests` | Create a request | Requester |
| GET | `/api/requests/{request_id}` | Retrieve request details | Authorized users |
| PATCH | `/api/requests/{request_id}/state` | Change request state | Authorized users, subject to lifecycle rules |
| PATCH | `/api/requests/{request_id}/assign` | Assign request to current agent | Agent |
| GET | `/api/requests/{request_id}/history` | Retrieve state-change history | Authorized users |

The `request_id` path parameter refers to the internal numeric database identifier, not the displayed request number.

### Filtering and Search

The request listing endpoint supports the following optional query parameters:

| Parameter | Description |
|---|---|
| state | Filter by lifecycle state; agents only |
| priority | Filter by request priority |
| search | Case-insensitive search by title or request number |

Example:

```text
GET /api/requests?priority=High&search=laptop
```

All filters operate within the authenticated user's authorized record scope.

### Authentication and CSRF Workflow

To use protected endpoints through Swagger UI or another API client:

1. Call `GET /csrf-token`.
2. Submit the token, email and password to `POST /login`.
3. Preserve the session cookie returned by the application.
4. Retrieve the rotated CSRF token using `GET /csrf-token`.
5. Include the token in the `X-CSRF-Token` header for JSON-based POST and PATCH request operations.

Read-only request endpoints require authentication but do not require the CSRF header.

The browser interface handles this workflow automatically.

### Create Request Example

**POST `/api/requests`**

```json
{
  "title": "Unable to connect to campus Wi-Fi",
  "description": "My laptop cannot connect to the wireless network.",
  "category": "Network",
  "priority": "High"
}
```

Expected successful response: HTTP 201 Created.

Supported categories:

- Hardware
- Software
- Account & Access
- Network
- Other

Supported priorities:

- Low
- Medium
- High

Request number, initial state, requester identity, assignment and timestamps are managed by the server.

### Change State Example

**PATCH `/api/requests/{request_id}/state`**

```json
{
  "state": "Resolved",
  "note": "Updated the network configuration and verified connectivity."
}
```

This operation requires an authorized agent and a request currently in the In Progress state.

Expected successful response: HTTP 200 OK.

### HTTP Response Codes

| Status Code | Description |
|---|---|
| 200 OK | Successful retrieval or update |
| 201 Created | Request successfully created |
| 400 Bad Request | Invalid lifecycle transition or missing mandatory note |
| 401 Unauthorized | Invalid credentials or unauthenticated access |
| 403 Forbidden | Insufficient permissions or invalid CSRF token |
| 404 Not Found | Request does not exist |
| 409 Conflict | Assignment conflict |
| 422 Unprocessable Entity | Input schema validation failure |
| 500 Internal Server Error | Unexpected server or database failure |

HTTP 422 is used for Pydantic schema validation failures, while HTTP 400 is used for invalid business operations.

## 11. Automated Testing

The application includes 12 automated API integration tests using Pytest and FastAPI TestClient.

Run the complete test suite from the repository root:

```bash
python -m pytest -v
```

### Test Coverage

| Test Scenario | Expected Result |
|---|---|
| Valid login | Successful authentication |
| Invalid credentials | HTTP 401 |
| Unauthenticated request access | HTTP 401 |
| Agent starts a new request | Successful transition and automatic assignment |
| New directly to Resolved | HTTP 400 |
| Requester accesses another requester's request | HTTP 403 |
| Valid request creation | HTTP 201 |
| Invalid request creation | HTTP 422 |
| Resolution without notes | HTTP 400 |
| Hold without a reason | HTTP 400 |
| Mutation without valid CSRF token | HTTP 403 |
| Successful state transition | Complete history record created |

### Database Isolation

Each test uses a temporary SQLite database with fictional test records.

FastAPI dependency overrides redirect database operations to the isolated test database. The test setup creates tables from SQLAlchemy metadata, enables foreign key enforcement and performs cleanup after execution.

The test suite is designed not to modify the development database.

### Latest Test Results

Verified locally on December 5, 2026:

```text
12 passed, 1 warning in 2.94s
```

All three mandatory automated testing scenarios are covered.

The warning concerns a third-party Starlette/HTTPX integration deprecation and does not prevent the tests from passing.

### Manual Testing

Manual verification was also performed through the browser interface and REST API, including authentication, request submission, assignment, lifecycle transitions, required notes, requester reopening and closure, history tracking and unauthorized access.

Automated tests cover API integration. Browser workflows were verified manually.

## 12. Assumptions and Design Decisions

- Seeded fictional accounts are sufficient for the demonstration; real institutional SSO is outside the project scope.
- Only requesters can create service requests.
- Agents can view and work requests across the system.
- Requests may remain unassigned until an agent takes responsibility.
- Existing assignments are not automatically overwritten.
- Agent-to-agent reassignment is outside the current scope.
- Closing a resolved request represents confirmation that the issue is fixed.
- The frontend requires explicit confirmation before closure.
- State filtering is restricted to agents.
- Search and priority filtering operate within authorized record scope.
- Assignment alone does not create a state-change history entry.
- Request numbers use a shortened UUID with a database uniqueness constraint.
- Timestamps are generated in UTC and displayed in Eastern time in the interface.
- SQLite was selected to simplify local installation and demonstration.
- The application is intended for local demonstration rather than production deployment.

## 13. Future Improvements

Given additional development time, the following improvements would be considered:

- Integrate institutional single sign-on and centralized identity management.
- Enable production HTTPS and secure cookie configuration.
- Introduce login rate limiting and server-side session revocation.
- Implement concurrency controls for simultaneous state changes and assignments.
- Add pagination and appropriate database indexes for larger datasets.
- Introduce request-number collision retry handling.
- Support a production database such as PostgreSQL.
- Expand automated browser testing, concurrency testing and accessibility verification.
- Improve operational monitoring and structured logging.

These improvements are outside the current assignment scope.

## 14. AI Usage

AI coding assistants were used as development and learning tools to support the implementation of this application. Their use included architectural discussions, code generation, debugging, technical explanations and documentation.

### ChatGPT

ChatGPT was used to support:

- Requirements analysis, architectural planning and evaluation of design decisions.
- Database modelling and application structure.
- Implementation guidance and generation of portions of the backend code.
- Implementation of authentication, authorization, CSRF protection and lifecycle validation.
- Troubleshooting, code review and technical explanations.
- Technical documentation.

### GitHub Copilot

GitHub Copilot was used to support:

- Frontend code generation and integration with existing backend functionality.
- User interface interactions and validation feedback.
- Frontend refinements and bug fixes.
- Generation of automated API integration tests and test fixtures.

### Developer Involvement and Verification

Development was carried out incrementally, with implementation decisions guided by the assignment requirements. AI-generated recommendations and code were reviewed, integrated and tested throughout the development process.

Verification activities included:

- Reviewing application architecture, database relationships and business logic against the assignment requirements.
- Executing and testing backend functionality through the REST API.
- Manually testing requester and agent workflows, including access restrictions and lifecycle transitions.
- Identifying missing validation feedback for mandatory lifecycle notes during frontend testing and correcting the issue.
- Verifying authentication, authorization, history tracking and server-side validation.
- Executing the automated test suite locally, with all 12 tests passing.

AI assistance was used to accelerate implementation and support technical learning. Responsibility for implementation decisions, integration, verification and the submitted application remains with the developer.

## 15. Project Scope

This application was developed for technical assessment and demonstration purposes. It uses fictional data and is not connected to University of Toronto production systems.

It is not intended to be deployed as a production service without further security, operational and scalability improvements.