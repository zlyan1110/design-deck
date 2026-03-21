Generate a complete question bank for the following system design domain and topics.

Domain: $ARGUMENTS

## Instructions

1. First, read @docs/prompt-templates.md to understand the exact JSON schemas, level tag definitions, and generation rules.
2. Read @data/system_design_classics.json as a reference for expected output quality and format.
3. For the given domain, determine 7-10 appropriate topics. If the user provided specific topic names after the domain name, use those instead.
4. For each topic, generate:
   - A knowledge brief (definition, core_concept, common_tradeoffs, real_world_examples, related_topics)
   - 1 concept card (level_tag: "universal")
   - 2-3 binary duels (level_tag: "mid", optionally 1 "senior")
   - 1 MCQ (level_tag: "mid")
   - 1 ordering question (level_tag: "mid")
   - 1 matching question (level_tag: "mid") — must include "explanation" field
   - Every question must have exactly 3 progressive hints
   - Optionally 1 additional duel or MCQ tagged "staff" if the topic has genuine org-level depth (multi-team architecture, migration strategy, cost modeling, cross-region)
5. Output as a single JSON file saved to `data/{domain_slug}.json` with this structure:

```json
{
  "domain": "Domain Name",
  "domain_slug": "domain-slug",
  "topics": [
    {
      "topic": "Topic Name",
      "difficulty_level": "mid",
      "knowledge_brief": { ... },
      "questions": [ ... ]
    }
  ]
}
```

## Level Tag Definitions (FAANG-aligned)

| level_tag   | FAANG Level   | Scope                     |
|-------------|---------------|---------------------------|
| "universal" | All levels    | Definitions, basic principles — things every engineer should know |
| "mid"       | L4 / SDE II   | Single-system design, standard interview tradeoffs |
| "senior"    | L5 / Senior   | Multi-system coordination, failure modes, scaling limits |
| "staff"     | L6+ / Staff+  | Org-wide architecture, migration planning, cost optimization |

Target distribution per topic (~7-8 questions): 1 universal, 3-5 mid, 1-2 senior, 0-1 staff.

## Quality Rules

- All scenarios must include concrete numbers (QPS, data size, user count, latency requirements)
- Binary duels and MCQs must have a clearly defensible correct answer for the given scenario
- MCQs must have exactly 4 options, 1 correct — no "all/none of the above"
- Ordering questions must have 4-6 steps with a clear, defensible correct order
- Matching questions must have exactly 4 pairs with unambiguous pairings and an explanation
- Explanations must include at least one specific metric, threshold, or technical mechanism — not just "X is better"
- Hints must genuinely progress: direction → narrowing → reveal
- Do NOT reuse the same scenario across multiple questions within a topic
- Cross-type diversity: don't test the same tradeoff in both a duel and an MCQ — each question type should cover a different angle
- All content must be technically accurate and interview-relevant

## Validation

After generating, verify:
- The JSON is valid (no trailing commas, proper escaping)
- Every question has exactly 3 hints
- Every ordering item has a unique correctPos starting from 0
- Every matching question has exactly 4 pairs AND an "explanation" field
- Every MCQ has exactly 4 options with ids "a", "b", "c", "d"
- level_tag is one of: "universal", "mid", "senior", "staff"
- question_type is one of: "concept", "duel", "ordering", "matching", "mcq"
- Difficulty distribution: at least 1 universal, at least 1 senior per topic

Print a summary: number of topics, total questions, breakdown by type and level.
