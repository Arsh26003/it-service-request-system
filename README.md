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

### Frontend and Accessibility-Oriented Design

- Shared two-tier application header, headset service-desk branding and role-appropriate navigation.
- Requester dashboards focus on personal requests; agent dashboards also show the authorized request distribution by status.
- Consistent typography, visual hierarchy, responsive layouts, visible focus indicators, semantic labels and inline validation feedback.
- Manual visual checks and user-acceptance feedback informed frontend refinements. Accessibility-related checks were limited to visual inspection and interaction feedback; a systematic keyboard, screen-reader, zoom/reflow or formal accessibility audit has not been completed. The design is accessibility-oriented; no WCAG or AODA compliance claim is made.

### Optional Smart Request Assistant

The Create Request page can automatically suggest a category and offer impact-based priority guidance after the requester pauses while entering a title and description. Suggestions may prefill untouched form fields, but remain editable and can be disabled; no request is saved until the requester explicitly submits it.

- Category guidance uses a locally fitted TF-IDF vectorizer and cosine similarity against 60 fictional examples (12 per category).
- Scores are aggregated as the mean of the three highest example similarities per category. The top category is suggested only at a score of at least `0.15` and a lead of at least `0.03`; otherwise the assistant abstains.
- Priority guidance uses transparent impact phrases rather than a trained model. It distinguishes widespread or essential-task blockage from individual disruption, minor inconvenience and insufficient or conflicting evidence.
- The frontend debounces analysis, protects manually edited category and priority fields independently, ignores stale responses and provides a per-field explanation.
- `POST /api/requests/suggest` requires requester authentication and a valid CSRF token. Authentication retrieves the current user through the existing database-backed dependency; the recommendation service does not persist request text or recommendations and does not create or modify request records.
- The assistant initializes its optional NLP model lazily. If it is unavailable, the rest of the application remains usable.
- Assistant dependency pins are scikit-learn 1.6.1, NumPy 2.2.4, SciPy 1.15.2, joblib 1.4.2 and threadpoolctl 3.6.0.

The reference set and rules are a small proof of concept, not production-validated. Similarity scores are not probabilities and are not displayed in the interface. See [docs/request-assistant.md](docs/request-assistant.md) for the workflow, thresholds, privacy notes and limitations.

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
| scikit-learn | Local TF-IDF vectorization and cosine-similarity support |
| NumPy, SciPy, joblib and threadpoolctl | Pinned scikit-learn runtime dependencies |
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
git clone https://github.com/Arsh26003/it-service-request-system.git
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

If PowerShell blocks script execution, run this command and then retry activating the virtual environment:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
```

This execution-policy change applies only to the current terminal session.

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

Optional recommendation path:
Create Request UI -> authenticated, CSRF-protected suggestion endpoint
                  -> lazy local assistant service -> fictional JSON examples
```

### Architectural Layers

- **Presentation:** Jinja2 templates, Bootstrap and JavaScript provide the user interface and communicate with the backend.
- **API:** FastAPI routers handle HTTP requests, validation, dependency resolution and response serialization.
- **Security:** Authentication dependencies, role checks, record-level permissions and CSRF validation protect application operations.
- **Service:** Business logic manages requests, assignments, lifecycle transitions and history.
- **Persistence:** SQLAlchemy models and database sessions manage relational data.
- **Configuration:** Environment variables provide database and session configuration.
- **Optional assistant:** The recommendation computation is local and non-persistent. Its authenticated route uses the existing database-backed current-user lookup; category examples are read from a fictional JSON reference file, and the fitted TF-IDF model is initialized on first use and cached for subsequent requests.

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
| POST | `/api/requests/suggest` | Suggest category and impact-based priority; creates no record | Requester with valid CSRF |
| GET | `/api/requests/{request_id}` | Retrieve request details | Authorized users |
| PATCH | `/api/requests/{request_id}/state` | Change request state | Authorized users, subject to lifecycle rules |
| PATCH | `/api/requests/{request_id}/assign` | Assign request to current agent | Agent |
| GET | `/api/requests/{request_id}/history` | Retrieve state-change history | Authorized users |

The `request_id` path parameter refers to the internal numeric database identifier, not the displayed request number.

The suggestion route is registered before the dynamic request-ID route. It validates the same title and description length limits as request creation, requires requester authorization and CSRF validation, and returns nullable recommendations with short explanations. Requester authorization uses the normal database-backed current-user lookup. The recommendation service does not persist the submitted text or recommendations and does not create or modify request records. Similarity scores are included for API transparency but are not shown in the UI.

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
| 503 Service Unavailable | Optional Smart Request Assistant initialization failure |

HTTP 422 is used for Pydantic schema validation failures, while HTTP 400 is used for invalid business operations.

## 11. Automated Testing

The application includes 39 automated tests using Pytest and FastAPI TestClient.

Run the complete test suite from the repository root:

```bash
python -m pytest -v
```

### Test Coverage

The suite covers authentication; request creation and input validation; requester record isolation; agent assignment and lifecycle transitions; mandatory notes; CSRF; history persistence; and Smart Request Assistant category, priority, abstention, role, CSRF, failure and no-database-write behavior. Assistant tests include independent fictional examples for each category and impact phrasing, including the campus Wi-Fi/coursework case.

### Database Isolation

Each test uses a temporary SQLite database with fictional test records.

FastAPI dependency overrides redirect database operations to the isolated test database. The test setup creates tables from SQLAlchemy metadata, enables foreign key enforcement and performs cleanup after execution.

The test suite is designed not to modify the development database.

### Latest Test Results

Verified locally on December 7, 2026:

```text
39 passed, 1 warning in 5.15s
```

All three mandatory automated testing scenarios are covered. `python -m pip check` completed with “No broken requirements found.”

The warning is a Starlette deprecation concerning use of `httpx` with `starlette.testclient` (the warning suggests `httpx2`). It does not prevent the tests from passing and remains an acknowledged dependency limitation.

### Manual API, Browser and User-Acceptance Testing

I manually checked the REST API for authentication, CSRF, request operations, authorization, lifecycle transitions and history, and used the browser to exercise requester and agent workflows. I visually inspected the login page at desktop size and used request-form and assistant testing to evaluate validation feedback and usability. These manual checks are separate from the automated suite and do not provide automated browser coverage.

User-acceptance testing led to iterative corrections, including visible feedback for missing hold, resolution and reopen reasons; closure confirmation feedback; automatic suggestions with stale-response and manual-selection protection; and priority guidance for natural individual-impact descriptions. I also manually verified the assistant recommendation for multiple students unable to access their campus accounts: category **Account & Access**, priority **High**. Full keyboard-only, screen-reader, zoom/reflow and formal accessibility verification remain outstanding. The application uses accessibility-oriented patterns but does not claim WCAG or AODA compliance.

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

## 13. Known Limitations

- The assistant uses a small fictional dataset and simple impact phrase rules; neither has production-level accuracy validation or broad language coverage.
- Similarity thresholds are proof-of-concept settings, not tuned or validated measurements. Priority rules may abstain on natural wording they do not recognize.
- A manually edited category or priority stays protected from automatic suggestions even if the field is cleared and suggestions are later re-enabled.
- A fresh clone and clean installation have not been independently verified.
- The test suite reports an existing Starlette/HTTPX `TestClient` deprecation warning, although `pip check` is clean.
- Full keyboard-only, screen-reader, zoom/reflow and formal accessibility audits remain outstanding. The UI is accessibility-oriented, with no WCAG or AODA compliance claim.

## 14. Future Improvements

Given additional development time, the following improvements would be considered:

- Integrate institutional single sign-on and centralized identity management.
- Enable production HTTPS and secure cookie configuration.
- Introduce login rate limiting and server-side session revocation.
- Implement concurrency controls for simultaneous state changes and assignments.
- Add pagination and appropriate database indexes for larger datasets.
- Introduce request-number collision retry handling.
- Support a production database such as PostgreSQL.
- Expand automated browser testing, concurrency testing and accessibility verification.
- Evaluate assistant recommendation quality, false suggestions and abstentions against a larger, representative, privacy-reviewed dataset before considering production use.
- Improve operational monitoring and structured logging.

These improvements are outside the current assignment scope.

## 15. AI Usage

I used ChatGPT and GitHub Copilot as engineering tools throughout the project. Both assisted with code generation; I analyzed the assignment requirements, made the architecture and scope decisions, directed implementation, evaluated usability, manually tested workflows and requested iterative refinements based on test results and user feedback.

### Contributions

- I used ChatGPT to explore requirements and architecture, and to assist with backend implementation and code generation, including the Smart Request Assistant's TF-IDF category workflow and impact-based priority rules.
- I used GitHub Copilot to assist with frontend implementation and code generation, API integration, visual refinements, validation feedback, debugging and regression-test generation.
- I used both tools for technical explanations, learning support and documentation. Their contributions overlapped during debugging, test design and iterative feature refinement.

### Engineering Decisions and Verification

I chose a layered FastAPI application and kept the assistant local, optional and non-persistent. I set the feature's boundaries, reviewed generated suggestions while integrating them, and used automated tests and manual API/browser checks to evaluate behavior. User-acceptance feedback led to corrections in lifecycle validation feedback, the assistant workflow and priority guidance.

The latest automated run on December 7, 2026 completed with **39 passed and one existing deprecation warning in 5.15s**; `python -m pip check` found no broken requirements. JavaScript syntax, template rendering and documentation formatting checks also passed. Manual accessibility evaluation was limited to visual inspection and interaction feedback; full keyboard, screen-reader, zoom/reflow and formal WCAG/AODA assessment remain outstanding.

## 16. Project Scope

This application was developed for technical assessment and demonstration purposes. It uses fictional data and is not connected to University of Toronto production systems.

The ten mandatory assignment requirements are tracked separately in [docs/requirements.md](docs/requirements.md); the Smart Request Assistant is an optional enhancement and does not replace them.

It is not intended to be deployed as a production service without further security, operational and scalability improvements.
