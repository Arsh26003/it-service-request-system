# Smart Request Assistant

The Smart Request Assistant is an optional, local proof of concept on the Create Request page. When automatic suggestions are enabled, it suggests a request category using a small fictional reference set and offers impact-based priority guidance after the requester pauses while entering the title and description. It may prefill untouched form fields, but does not assign or submit a request. Requesters can edit suggestions and must explicitly submit the form.

## Category recommendation

The reference dataset in `app/data/request_examples.json` contains 12 fictional examples for each of the five request categories. It contains no real university cases or personal information.

The service lazily fits one `TfidfVectorizer` on these examples the first time a recommendation is requested. The vectorizer lowercases text, normalizes Unicode accents, and uses both single words and two-word phrases. Later requests are transformed using that already-fitted vocabulary; the vectorizer is not retrained for each request.

TF-IDF (term frequency–inverse document frequency) gives more weight to terms that are distinctive in a document set and less weight to terms that appear in many examples. Cosine similarity compares the direction of the incoming request's weighted word vector with each reference example's vector. A value closer to 1 means the text vectors point in a more similar direction; it is not a probability, confidence estimate, accuracy measure, or guarantee that the category is correct.

For each category, the service sorts its example similarities and averages the three highest scores. It recommends the top-scoring category only when:

- Its category score is at least `0.15`.
- It exceeds the runner-up category score by at least `0.03`.

These are simple, configurable proof-of-concept thresholds, not values optimized against a validated dataset. Empty or out-of-vocabulary text, weak matches, and close category scores result in abstention. Abstention leaves category selection to the requester; an unmatched request is not automatically categorized as Other.

The API includes the raw category similarity for technical transparency, but the frontend intentionally does not display scores or percentages.

## Priority guidance

Priority is determined by transparent phrase rules applied to the title and description. The rules do not use a requester's name, role, or other personal characteristics, and words like “urgent” or “ASAP” alone do not set a priority.

- **High:** Explicit evidence of widespread disruption or blockage of an essential activity, such as being unable to submit an assignment or attend a class.
- **Medium:** Clear disruption to an individual's normal work or studies, including being prevented from accessing coursework, difficulty accessing course materials, interruption to daily work, or disruption to study and online classes.
- **Low:** A clearly minor inconvenience or a request for general assistance.
- **No suggestion:** Impact is not stated, evidence is contradictory, or the description does not match these rules.

Nearby negation and explicit no-impact wording are considered. If impact evidence conflicts, the service abstains and explains that the requester should choose based on the actual effect. These rules are intentionally small and cannot understand every sentence or context.

## Automatic suggestions and human oversight

1. The requester enters a nonempty title and at least 30 non-whitespace description characters, then pauses typing for about one second.
2. The browser sends the title and description to `POST /api/requests/suggest` through the centralized same-origin JSON helper, which sends the current CSRF token.
3. The endpoint enforces requester authentication, CSRF validation, and the same title/description length limits as request creation. It returns suggestions without creating or changing database records.
4. The service transforms the text locally, computes category similarity, and evaluates the impact-based priority rules.
5. A reliable suggestion can populate its corresponding field only if the requester has not manually edited that field. Category and priority are tracked independently. A sparkle marker, blue field border and concise explanation identify each automatically populated value.
6. Editing the title or description clears any still-automatic values and invalidates outstanding results. A response for older text is discarded. Manually edited fields are protected even if cleared and even if automatic suggestions are later re-enabled.
7. The **Enable automatic suggestions** checkbox is on by default. Turning it off stops future analysis and clears values that remain assistant-generated. Re-enabling suggestions reuses a completed result for unchanged text rather than sending a duplicate request.
8. Request creation remains a separate explicit submission step. The requester can change any suggestion before submitting.

Automatic analysis is debounced, and unchanged input is not requested repeatedly. A failed request is not retried automatically for the same unchanged input. Failure only affects suggestions; manual category and priority selection and the existing submission workflow remain available.

## Privacy and security

The feature uses no external LLM, inference service, API key, or model download. The endpoint uses the existing database-backed authentication dependency to retrieve the current user and validates the CSRF token. Recommendation computation does not persist request text or recommendations, create or modify request records, or log request text. If the optional NLP dependency or reference data cannot be loaded, the main application still starts; the suggestion endpoint returns a clear service-unavailable response while ordinary request creation remains available.

No database model, migration, lifecycle rule, or request-creation API contract is changed.

## Testing and limitations

Feature dependencies are pinned in `requirements.txt`: scikit-learn 1.6.1, NumPy 2.2.4, SciPy 1.15.2, joblib 1.4.2 and threadpoolctl 3.6.0. The service imports scikit-learn lazily and fits/caches the vectorizer on first use. If initialization fails, only the suggestion endpoint returns HTTP 503; the rest of the application remains available.

The final automated suite ran on December 5, 2026: **39 passed, 1 existing deprecation warning in 6.02 seconds**. `python -m pip check` found no broken requirements. Assistant tests use independent fictional examples and exercise recommendation and abstention behavior, endpoint authentication, agent rejection, CSRF, validation, successful suggestions, failure handling and the absence of database writes. The Wi-Fi/coursework acceptance example returns category **Network** and priority **Medium**.

I manually tested the recommendation endpoint and Create Request workflow. User-acceptance testing included the title “Campus account access is unavailable” and the description “Several students are unable to access their campus accounts, preventing them from signing in to university services.” It recommended category **Account & Access** and priority **High**. Testing also identified the missing priority for natural coursework-impact wording and requested a more visible assistant section; I updated the rules, added regression tests and refined the frontend. The automated suite is not browser automation.

The reference set is small and hand-authored, and the priority rules are simple phrase checks. Tests verify intended examples and safeguards only; they do not establish production accuracy, fairness, or broad language coverage. Future work should evaluate recommendation quality, false suggestions and abstentions against a larger, representative, privacy-reviewed dataset, improve negation/context handling and adjust thresholds only after measured validation.

The suite currently emits a Starlette deprecation warning because `starlette.testclient` uses `httpx`; the warning suggests `httpx2`. It does not fail tests, and dependency resolution is otherwise clean. Manually edited fields remain protected until the form is successfully reset after request creation; clearing a field or re-enabling suggestions does not clear that protection.
