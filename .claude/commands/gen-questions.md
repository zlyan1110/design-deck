Generate a complete question bank for the following system design domain and topics.

Domain: $ARGUMENTS

## Instructions

1. First, read @docs/prompt-templates.md to understand the exact JSON schemas and generation rules.
2. Read @data/system_design_classics.json as a reference for expected output quality and format.
3. For the given domain, determine 7-10 appropriate topics. If the user provided specific topic names after the domain name, use those instead.
4. For each topic, generate:
   - A knowledge brief (definition, core_concept, common_tradeoffs, real_world_examples, related_topics)
   - 1 concept card (level_tag: "universal")
   - 2-3 binary duels (level_tag: "mid", optionally 1 "senior")
   - 1 ordering question (level_tag: "mid")
   - 1 matching question (level_tag: "mid")
   - Every question must have exactly 3 progressive hints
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

## Quality Rules

- All scenarios must include concrete numbers (QPS, data size, user count)
- Binary duels must have a clearly defensible correct answer for the given scenario
- Ordering questions must have 4-6 steps with a clear, defensible correct order
- Matching questions must have exactly 4 pairs with unambiguous pairings
- Explanations must cite specific technical reasons, not vague generalities
- Hints must genuinely progress: direction → narrowing → reveal
- Do NOT reuse the same scenario across multiple questions within a topic
- All content must be technically accurate and interview-relevant

## Validation

After generating, verify:
- The JSON is valid (no trailing commas, proper escaping)
- Every question has exactly 3 hints
- Every ordering item has a unique correctPos starting from 0
- Every matching question has exactly 4 pairs
- level_tag is one of: "universal", "mid", "senior"
- question_type is one of: "concept", "duel", "ordering", "matching"

Print a summary: number of topics, total questions, breakdown by type and level.
