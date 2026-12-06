import json
import logging
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.enums import Category, Priority

logger = logging.getLogger(__name__)

REFERENCE_DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "request_examples.json"
MIN_CATEGORY_SIMILARITY = 0.15
MIN_CATEGORY_MARGIN = 0.03
TOP_EXAMPLES_PER_CATEGORY = 3

CATEGORY_SUBJECTS = {
    Category.HARDWARE: "devices and physical equipment",
    Category.SOFTWARE: "applications and software",
    Category.ACCOUNT_ACCESS: "account sign-in and permissions",
    Category.NETWORK: "network and wireless connectivity",
    Category.OTHER: "general IT support and technology guidance",
}

_HIGH_IMPACT_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\b(?:multiple|several|many|all)\s+(?:users|people|students|staff|faculty|colleagues|devices|classes|departments)\b",
        r"\b(?:campus|service|system)[ -]wide\s+(?:outage|disruption|failure|unavailable|issue)\b",
        r"\b(?:unable to|not able to|cannot|can't|cant)\s+(?:work|study|teach|attend (?:a )?(?:class|lecture)|submit (?:coursework|(?:(?:my|an?)\s+)?assignment)|access (?:coursework|course materials|the learning platform|the exam system))\b",
    )
)
_MEDIUM_IMPACT_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\b(?:affecting|disrupting|interrupting|delaying|slowing down)\s+(?:my|our)\s+(?:(?:daily|normal)\s+)?(?:work|studies|classes|coursework|tasks)\b",
        r"\bpreventing me from (?:working|studying|completing my (?:work|coursework|tasks))\b",
        r"\bpreventing me from (?:accessing|opening|viewing) (?:my )?(?:coursework|course materials|class materials)\b",
        r"\baffecting my ability to (?:study|work|complete (?:my )?(?:work|studies|coursework|tasks)|access (?:my )?(?:coursework|course materials|class materials)|attend (?:online )?classes)\b",
        r"\b(?:unable to|not able to|cannot|can't|cant)\s+(?:complete|finish|do)\s+(?:my|the usual|my usual)\s+(?:work|studies|tasks|coursework)(?:\s+normally)?\b",
        r"\bmak(?:e|es|ing) it difficult to (?:access|open|view) (?:my )?(?:coursework|course materials|class materials)\b",
        r"\b(?:disrupting|interrupting|affecting|impacting) my ability to (?:study|work|complete (?:my )?(?:work|studies|coursework|tasks)|access (?:my )?(?:coursework|course materials|class materials)|attend (?:online )?classes)\b",
    )
)
_LOW_IMPACT_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\b(?:minor|small|slight)\s+(?:inconvenience|issue|problem|delay)\b",
        r"\b(?:general assistance|general guidance|how do i|how can i|where can i|question about|information about|requesting information|non[- ]urgent|not urgent)\b",
    )
)
_NO_IMPACT_PATTERNS = tuple(
    re.compile(pattern)
    for pattern in (
        r"\bno (?:impact|disruption|effect)\b",
        r"\bnot (?:affecting|impacting|disrupting|preventing)\b",
        r"\b(?:does not|doesn't|do not|don't|is not|isn't|are not|aren't)\s+(?:affect|impact|disrupt|prevent)\b",
    )
)
_NEGATION_PATTERN = re.compile(
    r"\b(?:not|no|never|doesn't|does not|don't|do not|isn't|is not|aren't|are not|without)\b"
)


@dataclass(frozen=True)
class _CategoryModel:
    vectorizer: Any
    reference_vectors: Any
    reference_categories: tuple[Category, ...]


class RequestAssistantUnavailable(RuntimeError):
    """Raised when the optional assistant cannot produce recommendations."""


@lru_cache(maxsize=1)
def _load_category_model() -> _CategoryModel:
    try:
        examples = json.loads(REFERENCE_DATA_PATH.read_text(encoding="utf-8"))
        texts: list[str] = []
        categories: list[Category] = []
        for example in examples:
            category = Category(example["category"])
            text = f'{example["title"]} {example["description"]}'.strip()
            if not text:
                raise ValueError("Reference example text cannot be empty")
            texts.append(text)
            categories.append(category)

        if set(categories) != set(Category):
            raise ValueError("Reference examples must cover every request category")

        from sklearn.feature_extraction.text import TfidfVectorizer

        vectorizer = TfidfVectorizer(
            lowercase=True,
            strip_accents="unicode",
            ngram_range=(1, 2),
        )
        reference_vectors = vectorizer.fit_transform(texts)
        return _CategoryModel(
            vectorizer=vectorizer,
            reference_vectors=reference_vectors,
            reference_categories=tuple(categories),
        )
    except (ImportError, OSError, KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
        logger.warning("Smart request assistant is unavailable (%s)", type(exc).__name__)
        raise RequestAssistantUnavailable from exc


def _recommend_category(
    title: str,
    description: str,
) -> tuple[Category | None, float | None, str]:
    combined_text = f"{title.strip()} {description.strip()}".strip()
    if not combined_text:
        return None, None, "Add a title and description before requesting suggestions."

    try:
        from sklearn.metrics.pairwise import cosine_similarity

        model = _load_category_model()
        request_vector = model.vectorizer.transform([combined_text])
        if request_vector.nnz == 0:
            return None, None, "The request wording does not match the reference examples closely enough."

        similarities = cosine_similarity(
            request_vector,
            model.reference_vectors,
        )[0]
        category_scores: list[tuple[Category, float]] = []
        for category in Category:
            matching_scores = [
                float(similarities[index])
                for index, example_category in enumerate(model.reference_categories)
                if example_category == category
            ]
            matching_scores.sort(reverse=True)
            top_scores = matching_scores[:TOP_EXAMPLES_PER_CATEGORY]
            category_scores.append((category, sum(top_scores) / len(top_scores)))

        category_scores.sort(key=lambda item: item[1], reverse=True)
        best_category, best_score = category_scores[0]
        runner_up_score = category_scores[1][1]
    except RequestAssistantUnavailable:
        raise
    except (ImportError, TypeError, ValueError) as exc:
        logger.warning("Smart request recommendation failed (%s)", type(exc).__name__)
        raise RequestAssistantUnavailable from exc

    if best_score < MIN_CATEGORY_SIMILARITY:
        return None, None, "There is not enough similarity to the reference examples; choose a category manually."
    if best_score - runner_up_score < MIN_CATEGORY_MARGIN:
        return None, None, "The request could fit more than one category; choose the best match manually."

    return (
        best_category,
        round(best_score, 4),
        f"The title and description are most similar to reference examples about {CATEGORY_SUBJECTS[best_category]}.",
    )


def _has_negation(text: str, match_start: int) -> bool:
    clause_start = max(
        text.rfind(".", 0, match_start),
        text.rfind("!", 0, match_start),
        text.rfind("?", 0, match_start),
        text.rfind(";", 0, match_start),
        text.rfind("\n", 0, match_start),
    ) + 1
    preceding_words = re.findall(r"[\w']+", text[clause_start:match_start])[-3:]
    return bool(_NEGATION_PATTERN.search(" ".join(preceding_words)))


def _has_unnegated_match(text: str, patterns: tuple[re.Pattern[str], ...]) -> bool:
    return any(
        not _has_negation(text, match.start())
        for pattern in patterns
        for match in pattern.finditer(text)
    )


def recommend_priority(title: str, description: str) -> tuple[Priority | None, str]:
    text = f"{title} {description}".casefold().replace("’", "'")
    if any(pattern.search(text) for pattern in _NO_IMPACT_PATTERNS):
        return None, "The description gives conflicting impact information; choose a priority based on the actual effect."

    high_impact = _has_unnegated_match(text, _HIGH_IMPACT_PATTERNS)
    medium_impact = _has_unnegated_match(text, _MEDIUM_IMPACT_PATTERNS)
    low_impact = _has_unnegated_match(text, _LOW_IMPACT_PATTERNS)

    if high_impact and low_impact:
        return None, "The description gives conflicting impact information; choose a priority based on the actual effect."
    if high_impact:
        return Priority.HIGH, "The report indicates that multiple people or an essential activity are affected."
    if medium_impact and low_impact:
        return None, "The description gives conflicting impact information; choose a priority based on the actual effect."
    if medium_impact:
        return Priority.MEDIUM, "The issue is disrupting an individual's normal work or studies."
    if low_impact:
        return Priority.LOW, "The report describes a minor issue or a request for general assistance."
    return None, "There is not enough information about the impact to suggest a priority."


def make_suggestions(title: str, description: str) -> dict[str, Category | Priority | float | str | None]:
    category, similarity, category_explanation = _recommend_category(title, description)
    priority, priority_explanation = recommend_priority(title, description)
    return {
        "suggested_category": category,
        "category_similarity": similarity,
        "category_explanation": category_explanation,
        "suggested_priority": priority,
        "priority_explanation": priority_explanation,
    }
