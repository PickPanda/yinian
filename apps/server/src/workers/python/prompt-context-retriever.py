import json
import re
import sys
from difflib import SequenceMatcher


TOKEN_RE = re.compile(r"[a-z0-9_]+", re.IGNORECASE)
CJK_RE = re.compile(r"[\u4e00-\u9fff]+")


def normalize_text(value):
    return str(value or "").strip().lower()


def tokenize(value):
    text = normalize_text(value)
    tokens = []
    tokens.extend(TOKEN_RE.findall(text))

    for block in CJK_RE.findall(text):
        if len(block) == 1:
            tokens.append(block)
            continue

        for index in range(len(block) - 1):
            tokens.append(block[index : index + 2])

    return tokens


def build_token_stats(tokens):
    counts = {}
    for token in tokens:
        counts[token] = counts.get(token, 0) + 1
    return counts


def overlap_score(query_tokens, item_tokens):
    if not query_tokens or not item_tokens:
        return 0.0

    query_counts = build_token_stats(query_tokens)
    item_counts = build_token_stats(item_tokens)
    overlap = sum(min(query_counts.get(token, 0), item_counts.get(token, 0)) for token in query_counts)
    return overlap / max(len(query_tokens), 1)


def coverage_score(query_tokens, item_tokens):
    if not query_tokens or not item_tokens:
        return 0.0

    item_token_set = set(item_tokens)
    matched = sum(1 for token in set(query_tokens) if token in item_token_set)
    return matched / max(len(set(query_tokens)), 1)


def sequence_score(query_text, item_text):
    if not query_text or not item_text:
        return 0.0

    return SequenceMatcher(None, query_text, item_text).ratio()


def exact_bonus(query_text, item_text):
    if not query_text or not item_text:
        return 0.0

    if query_text in item_text:
        return 0.15

    query_words = [word for word in TOKEN_RE.findall(query_text) if len(word) >= 3]
    if any(word in item_text for word in query_words):
        return 0.08

    return 0.0


def score_item(query, item):
    query_text = normalize_text(query)
    item_text = normalize_text(item.get("text"))
    query_tokens = tokenize(query_text)
    item_tokens = tokenize(item_text)
    priority = float(item.get("priority", 1.0) or 1.0)

    score = (
        overlap_score(query_tokens, item_tokens) * 0.5
        + coverage_score(query_tokens, item_tokens) * 0.25
        + sequence_score(query_text, item_text) * 0.2
        + exact_bonus(query_text, item_text)
    )

    if item.get("kind") == "artifact":
        score += 0.03

    return max(score * priority, 0.0)


def main():
    raw = sys.stdin.read()
    payload = json.loads(raw or "{}")
    query = payload.get("query", "")
    limit = int(payload.get("limit", 6) or 6)
    items = payload.get("items", [])

    ranked = []
    for item in items:
        if not isinstance(item, dict):
            continue

        text = str(item.get("text", "")).strip()
        if not text:
            continue

        ranked.append(
            {
                "id": str(item.get("id", "")),
                "kind": str(item.get("kind", "")),
                "label": str(item.get("label", "")),
                "text": text,
                "score": round(score_item(query, item), 4),
            }
        )

    ranked.sort(key=lambda item: item["score"], reverse=True)

    if not normalize_text(query):
        ranked = sorted(
            ranked,
            key=lambda item: (0 if item["kind"] == "message" else 1, -item["score"]),
        )

    sys.stdout.write(json.dumps({"entries": ranked[: max(limit, 1)]}, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # noqa: BLE001
        sys.stderr.write(str(error))
        sys.exit(1)
