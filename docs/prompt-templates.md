# DesignDeck Content Generation Pipeline — Prompt Templates

## How to Use

This document contains two prompt templates:

1. **Step 1**: Generate Knowledge Briefs from a topic list
2. **Step 2**: Generate Questions from a knowledge brief

**Workflow:**
1. Prepare your topic list (domain name + topic names)
2. Run Step 1 prompt for each topic → get knowledge briefs (JSON)
3. Run Step 2 prompt for each brief → get questions (JSON)
4. Human review: check accuracy, clarity, difficulty tags

**For Claude Code / chat:** Copy the prompt, replace the `{{VARIABLES}}`, paste and run.
**For Batch API:** Use these as the `messages[0].content` in your API calls.

---

## Step 1: Generate Knowledge Brief

### Prompt Template

```
You are a system design interview expert creating structured knowledge briefs for a gamified learning app called DesignDeck. The app targets mid-level software engineers (L4/SDE2) preparing for FAANG system design interviews.

Generate a knowledge brief for the following topic:

Domain: {{DOMAIN_NAME}}
Topic: {{TOPIC_NAME}}

Output ONLY valid JSON with no markdown backticks, no preamble, no explanation. Follow this exact schema:

{
  "topic": "{{TOPIC_NAME}}",
  "domain": "{{DOMAIN_NAME}}",
  "difficulty_level": "mid",
  "knowledge_brief": {
    "definition": "One clear sentence defining this concept.",
    "core_concept": "2-3 sentences explaining the core technical idea, focusing on WHY this matters in system design interviews. Include the key design decisions or challenges associated with this topic.",
    "common_tradeoffs": [
      "Tradeoff A (option 1 pros) vs (option 2 pros)",
      "Tradeoff B ...",
      "Tradeoff C ..."
    ],
    "real_world_examples": [
      "Company X uses this for Y",
      "Company Z uses this for W",
      "Company A uses this for B"
    ],
    "related_topics": ["Topic 1", "Topic 2", "Topic 3", "Topic 4"]
  }
}

Rules:
- definition must be exactly ONE sentence, clear enough for a beginner
- core_concept should explain what an interviewer expects you to know, not textbook theory
- common_tradeoffs must be real engineering tradeoffs, formatted as "X (advantage) vs Y (advantage)"
- real_world_examples must reference real companies and their actual usage, not made-up examples
- difficulty_level should be "beginner" for fundamental concepts, "mid" for standard interview topics, "advanced" for senior/staff-level topics
- related_topics should list 3-5 topics that are commonly discussed together in interviews
```

### Example Input

```
Domain: System Design Classics
Topic: URL Shortener
```

### Example Output

```json
{
  "topic": "URL Shortener",
  "domain": "System Design Classics",
  "difficulty_level": "mid",
  "knowledge_brief": {
    "definition": "A service that maps short codes to long URLs, enabling compact sharing and click analytics.",
    "core_concept": "The core challenge is generating unique short codes at scale. Key decisions include ID generation strategy (counter-based vs hash-based), storage choice (key-value store for fast lookups), and handling the extreme read-to-write ratio (~100:1). Caching hot URLs is critical since a small percentage of URLs receive the majority of traffic (power-law distribution).",
    "common_tradeoffs": [
      "Counter-based IDs (guaranteed unique, predictable) vs Hash-based IDs (no central coordinator, but collision risk)",
      "SQL (ACID, easy analytics) vs NoSQL (faster key-value lookups, horizontal scaling)",
      "Cache-all vs Cache-hot (memory cost vs cache hit ratio)"
    ],
    "real_world_examples": [
      "bit.ly uses distributed ID generation with base62 encoding",
      "TinyURL stores mappings in a distributed key-value store",
      "t.co (Twitter) pre-generates short URLs for every shared link"
    ],
    "related_topics": ["Base62 Encoding", "Consistent Hashing", "CDN Caching", "Rate Limiting"]
  }
}
```

---

## Step 2: Generate Questions from Knowledge Brief

### Prompt Template

```
You are a system design interview expert creating quiz questions for a gamified learning app called DesignDeck. The app uses four question types to teach system design concepts through daily 3-5 minute practice sessions.

Given this knowledge brief, generate a complete question set:

Domain: {{DOMAIN_NAME}}
Topic: {{TOPIC_NAME}}
Knowledge Brief:
{{PASTE THE KNOWLEDGE BRIEF JSON HERE}}

Generate the following questions:
- 1 concept card (type: "concept") — tagged "universal" level
- 2-3 binary duels (type: "duel") — tagged "mid" level, with 1 optionally tagged "senior"
- 1 ordering question (type: "ordering") — tagged "mid" level
- 1 matching question (type: "matching") — tagged "mid" level

Output ONLY valid JSON array with no markdown backticks, no preamble. Each question must follow the exact schemas below.

=== CONCEPT CARD SCHEMA ===
{
  "question_type": "concept",
  "level_tag": "universal",
  "content": {
    "front": {
      "emoji": "single emoji representing the concept",
      "scenario": "2-3 sentences describing a real engineering scenario where this concept is needed. Don't name the concept — let the user think about what solves this problem.",
      "hint": "A nudge toward the answer without giving it away, starting with 'Think about...'"
    },
    "back": {
      "term": "The concept name",
      "definition": "1-2 sentences defining the concept clearly. Include a key technical detail that makes it memorable.",
      "example": "One specific, real-world example with a company name and concrete detail.",
      "tags": ["tag1", "tag2", "tag3"]
    }
  },
  "hints": [
    "Level 1: Directional hint — point toward the general area without naming the answer",
    "Level 2: Specific hint — narrow it down significantly",
    "Level 3: Reveal — state the answer and explain why"
  ]
}

=== BINARY DUEL SCHEMA ===
{
  "question_type": "duel",
  "level_tag": "mid",
  "content": {
    "scenario": "2-3 sentences describing a specific engineering scenario with concrete numbers (QPS, data size, user count). The scenario must make one option clearly better than the other.",
    "optionA": {
      "name": "Technology or approach name",
      "icon": "single emoji",
      "desc": "One-line description (under 8 words)"
    },
    "optionB": {
      "name": "Technology or approach name",
      "icon": "single emoji",
      "desc": "One-line description (under 8 words)"
    },
    "correct": "A or B",
    "explanation": "3-4 sentences explaining WHY the correct answer is better for THIS specific scenario. Must address why the other option falls short. Include a concrete technical reason, not just 'it's better for this use case.'"
  },
  "hints": [
    "Level 1: Directional hint about what aspect of the scenario matters most",
    "Level 2: Narrow it down — point to the key technical differentiator",
    "Level 3: State the answer with a concise reason"
  ]
}

=== ORDERING SCHEMA ===
{
  "question_type": "ordering",
  "level_tag": "mid",
  "content": {
    "scenario": "A clear instruction: 'Put these steps in the correct order for [specific process]:'",
    "items": [
      {"id": "a", "text": "Step description (1 sentence, concise)", "correctPos": 0},
      {"id": "b", "text": "Step description", "correctPos": 1},
      {"id": "c", "text": "Step description", "correctPos": 2},
      {"id": "d", "text": "Step description", "correctPos": 3},
      {"id": "e", "text": "Step description", "correctPos": 4}
    ],
    "explanation": "2-3 sentences explaining the correct order and WHY this sequence matters. Highlight any step where the order is surprising or commonly confused."
  },
  "hints": [
    "Level 1: Hint about what must happen first or last",
    "Level 2: Hint about a dependency between two specific steps",
    "Level 3: State the correct order with brief justification"
  ]
}

Notes on ordering questions:
- Use 4-6 steps (5 is ideal)
- Items must have a clear, defensible correct order
- The process should be a real system design flow (write path, read path, request lifecycle, etc.)
- correctPos is 0-indexed

=== MATCHING SCHEMA ===
{
  "question_type": "matching",
  "level_tag": "mid",
  "content": {
    "scenario": "Match each [category] to its [attribute]:",
    "pairs": [
      {"left": "Technology/component name", "right": "Its primary use case or characteristic (concise)", "id": "unique_2char_id"},
      {"left": "...", "right": "...", "id": "..."},
      {"left": "...", "right": "...", "id": "..."},
      {"left": "...", "right": "...", "id": "..."}
    ]
  },
  "hints": [
    "Level 1: General hint about one easy pair to start with",
    "Level 2: Hint distinguishing two commonly confused items",
    "Level 3: List all correct pairings"
  ]
}

Notes on matching questions:
- Always exactly 4 pairs
- Left side: short names (1-3 words)
- Right side: descriptions (under 10 words each)
- Pairs must be unambiguous — each left matches exactly one right
- id should be 2 lowercase letters derived from the left item

=== GENERAL RULES ===
- All scenarios must include concrete numbers where applicable (QPS, data size, user count, latency requirements)
- Binary duels must have a clearly defensible correct answer for the given scenario — avoid "it depends" situations
- Explanations must be technically accurate and cite specific technical reasons, not vague generalities
- Hints must be genuinely progressive: Level 1 gives direction, Level 2 narrows significantly, Level 3 essentially reveals the answer
- Every question needs exactly 3 hints
- level_tag: "universal" for concept cards, "mid" for standard interview topics, "senior" for staff-level depth
- Do NOT use the same scenario across multiple questions — each question must present a different angle on the topic
```

### Example Input

```
Domain: System Design Classics
Topic: Chat System
Knowledge Brief:
{
  "topic": "Chat System",
  "domain": "System Design Classics",
  "difficulty_level": "mid",
  "knowledge_brief": {
    "definition": "A real-time messaging system supporting 1:1 and group conversations with message delivery guarantees.",
    "core_concept": "The core challenges are maintaining persistent connections for real-time delivery (WebSockets), ensuring message ordering within a conversation, handling offline users (store-and-forward), and scaling to millions of concurrent connections.",
    "common_tradeoffs": [
      "WebSockets (low latency, bidirectional) vs Long Polling (simpler, more compatible)",
      "Per-message push vs Batch delivery (latency vs efficiency)",
      "Strong ordering (sequential IDs) vs Eventual ordering (timestamps with conflict resolution)"
    ],
    "real_world_examples": [
      "WhatsApp uses Erlang for handling millions of concurrent connections per server",
      "Slack uses WebSockets with a fallback to long polling",
      "Discord uses Elixir/Erlang for its real-time gateway"
    ],
    "related_topics": ["WebSockets", "Message Queues", "Presence System", "Push Notifications"]
  }
}
```

### Example Output (truncated to show format)

```json
[
  {
    "question_type": "concept",
    "level_tag": "universal",
    "content": {
      "front": {
        "emoji": "💬",
        "scenario": "You need to deliver messages between users instantly — when Alice sends a message, Bob should see it within milliseconds, even if they're on different servers.",
        "hint": "Think about what kind of connection stays open between client and server..."
      },
      "back": {
        "term": "WebSocket Connection",
        "definition": "A persistent, bidirectional communication channel between client and server. Unlike HTTP request-response, WebSockets keep the connection open so the server can push messages to the client instantly.",
        "example": "Slack maintains a WebSocket per user. When a message is sent, the server pushes it directly through the recipient's open connection — no polling needed.",
        "tags": ["real-time", "networking", "chat"]
      }
    },
    "hints": [
      "Regular HTTP requires the client to ask the server for updates — but chat needs the server to push instantly",
      "There's a protocol that keeps a connection open so data can flow in both directions at any time",
      "WebSockets maintain a persistent connection — the server can push messages to the client without waiting for a request."
    ]
  },
  {
    "question_type": "duel",
    "level_tag": "mid",
    "content": {
      "scenario": "Your chat app has 10M daily users. You need to track who is 'online' and show it to their contacts. The status must update within 5 seconds of a user going offline.",
      "optionA": {"name": "Heartbeat + Redis", "icon": "💓", "desc": "Clients send periodic pings; Redis stores last-seen"},
      "optionB": {"name": "WebSocket Connection State", "icon": "🔌", "desc": "Track online status by connection state"},
      "correct": "A",
      "explanation": "Heartbeat + Redis is more reliable. WebSocket connection state can be misleading — connections may linger after network drops, and users may have multiple devices. A heartbeat every 5 seconds with a 10-second TTL in Redis provides accurate, device-aggregated presence."
    },
    "hints": [
      "What happens if a user's phone loses signal — does the WebSocket close immediately?",
      "TCP connections can stay 'open' for minutes after actual network loss. You need an application-level check.",
      "Heartbeats actively verify the client is alive. Redis TTL automatically cleans up stale entries."
    ]
  }
]
```

---

## Batch Generation Workflow

If generating all 8 domains at once:

### Step 1: Prepare topic list

```
Caching: Cache Strategies, Cache Invalidation, CDN, Redis vs Memcached, Write-Through vs Write-Behind, Cache Stampede, Distributed Cache
Databases & Storage: SQL vs NoSQL, Database Sharding, Replication, Indexing, ACID vs BASE, Partitioning, Connection Pooling
Networking & APIs: REST vs GraphQL, gRPC, WebSockets, DNS, API Gateway, Load Balancer Types, SSL/TLS
Messaging & Streaming: Kafka vs RabbitMQ, Pub/Sub, Event-Driven Architecture, CQRS, Dead Letter Queues, Exactly-Once Delivery
Scalability Patterns: Horizontal vs Vertical Scaling, Rate Limiting, Circuit Breaker, Backpressure, Auto-scaling, Database Read Replicas
System Design Classics: URL Shortener, Chat System, News Feed, Notification System, Rate Limiter, Web Crawler, Search Autocomplete
Distributed Systems: CAP Theorem, Consensus Algorithms, Consistent Hashing, Leader Election, Distributed Locking, Vector Clocks
Cloud & Infrastructure: Containers vs Serverless, Service Mesh, CI/CD Pipeline, Monitoring & Alerting, Blue-Green Deployment, Infrastructure as Code
```

### Step 2: For each topic, run Step 1 prompt → save brief JSON
### Step 3: For each brief, run Step 2 prompt → save questions JSON
### Step 4: Merge all JSONs into one file per domain
### Step 5: Human review

### Estimated output
- 8 domains × ~10 topics = ~80 topics
- ~80 briefs + ~480 questions (6 per topic)
- In Claude Code: ~80 messages for briefs + ~80 messages for questions = ~160 messages total

---

## Quality Checklist (for Human Review)

For each question, verify:

- [ ] Factual accuracy: Is the correct answer actually correct?
- [ ] Scenario realism: Would this scenario come up in a real interview?
- [ ] Unambiguous: Is there clearly one best answer for the given scenario?
- [ ] Explanation quality: Does it explain WHY, not just WHAT?
- [ ] Hint progression: Do hints genuinely go from vague → specific → reveal?
- [ ] Level tag accuracy: Is "universal" really basic enough? Is "senior" really advanced?
- [ ] No duplicate angles: Does this question test something different from other questions on the same topic?
- [ ] Concrete numbers: Does the scenario include specific scale/performance numbers?
