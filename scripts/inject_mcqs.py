#!/usr/bin/env python3
"""Inject MCQ questions into domain JSON files for 6 domains that lack them."""

import json
import os

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'data')

# ── MCQs by domain → topic ────────────────────────────────────────────────────

MCQ_MAP = {
    "caching": {
        "Cache Strategies": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're building an inventory service for a flash-sale platform. Writes happen in bursts (10,000/s peak) and the DB can only handle 2,000 writes/s. You can tolerate losing up to 5 seconds of write data in a crash. Which caching strategy best absorbs the write spike?",
                "options": [
                    {"id": "a", "text": "Cache-Aside: application writes directly to DB and invalidates cache on each write."},
                    {"id": "b", "text": "Write-Through: every write goes to cache and DB synchronously before returning."},
                    {"id": "c", "text": "Write-Back (Write-Behind): writes land in cache first and are flushed to DB asynchronously."},
                    {"id": "d", "text": "Read-Through: cache intercepts reads and lazily populates from DB; writes bypass cache."}
                ],
                "correctId": "c",
                "explanation": "Write-Back absorbs the write spike by accepting writes in-memory first and batching them to the DB asynchronously — the 10,000 writes/s go to cache while the DB sees only the coalesced flush rate (~2,000/s). Cache-Aside and Write-Through both hit the DB synchronously on every write, which would overwhelm it at 10,000/s. Read-Through doesn't help write performance at all. The 5-second crash tolerance fits the async flush window."
            },
            "hints": [
                "Focus on which strategy decouples the write path from the database to absorb the burst.",
                "Cache-Aside and Write-Through both involve synchronous DB writes — that doesn't solve an overloaded DB.",
                "Write-Back accepts writes into cache first and flushes to DB asynchronously, acting as a write buffer."
            ]
        },
        "Cache Invalidation": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your e-commerce platform caches product prices in Redis with a 10-minute TTL. A pricing team member updates a price in the database — users must see the new price within 30 seconds across all 20 app servers. Which invalidation approach satisfies this SLA most reliably?",
                "options": [
                    {"id": "a", "text": "Reduce TTL to 30 seconds — cache entries expire and the next read fetches the fresh price."},
                    {"id": "b", "text": "Event-driven invalidation: the DB change triggers a message that all app servers consume to delete the specific cache key."},
                    {"id": "c", "text": "Cache versioning: embed a version number in the key and bump it on each update; old keys expire after 10 minutes."},
                    {"id": "d", "text": "Write-Through on the pricing service: update both DB and Redis on every price change synchronously."}
                ],
                "correctId": "b",
                "explanation": "Event-driven invalidation is the only option that guarantees sub-30-second propagation regardless of when entries were cached. Reducing TTL to 30 seconds (option A) increases cache miss rate 20x and hammers the DB for all 20 servers on expiry. Write-Through (option D) works only if the pricing service owns the cache key — but product pages on app servers have their own local Redis entries that still need invalidation. Cache versioning still leaves stale keys alive for up to 10 minutes."
            },
            "hints": [
                "TTL-based approaches always have a worst-case lag equal to the TTL — can a 30s TTL guarantee freshness within 30s?",
                "The challenge is propagating the change to all 20 app servers. Which approach actively pushes invalidation vs passively waiting for expiry?",
                "Event-driven invalidation (e.g., via Pub/Sub or a message queue) lets all servers react to the price change event within milliseconds."
            ]
        },
        "CDN": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You run a news website with 50M daily users. Articles are published once and rarely change. User-generated comments update every few seconds and must always be current. Your CDN currently caches entire HTML pages with a 5-minute TTL, causing stale comment counts. What's the best fix?",
                "options": [
                    {"id": "a", "text": "Set a 0-second TTL on all pages to disable caching and always fetch from origin."},
                    {"id": "b", "text": "Serve article body from CDN with a long TTL (24h); load comment counts via a separate API call from the browser."},
                    {"id": "c", "text": "Set TTL to 10 seconds across all pages to reduce staleness while keeping some caching benefit."},
                    {"id": "d", "text": "Use CDN edge-side logic to rewrite comment counts before serving the cached page."}
                ],
                "correctId": "b",
                "explanation": "Splitting static article content from dynamic comment data is the standard CDN pattern. The article body can be cached for 24 hours (TTL matches update frequency: never), while comment counts are fetched client-side via a lightweight API call — ensuring freshness without cache busting. A 0-second TTL eliminates CDN value entirely and forces all 50M daily users to hit origin. A 10-second TTL still causes stale data and massively increases origin load. Edge-side rewriting requires ESI (Edge Side Includes), which most CDNs support poorly and adds operational complexity."
            },
            "hints": [
                "The article content and the comment counts have very different update frequencies — should they share the same caching policy?",
                "CDNs excel at caching static or rarely-changing content. Dynamic data is better handled separately at the client or API level.",
                "Separate the response: CDN caches the article HTML (24h TTL), browser fetches comment counts via API with no caching."
            ]
        },
        "Redis vs Memcached": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're designing a real-time leaderboard for a mobile game with 2M active players. You need to store each player's score, retrieve the top 100 players in under 5ms, and support atomic score increments. Which technology is the right choice?",
                "options": [
                    {"id": "a", "text": "Memcached: store scores as string key-value pairs and sort them in application code on every read."},
                    {"id": "b", "text": "Redis Sorted Sets: store scores natively with ZADD/ZRANGE commands for O(log N) inserts and O(log N + K) range queries."},
                    {"id": "c", "text": "Redis Strings with INCR: store each player's score as a string and rebuild the top-100 list periodically with a background job."},
                    {"id": "d", "text": "Memcached with CAS (Check-And-Set): use compare-and-swap for atomic updates and store the full sorted list as one key."}
                ],
                "correctId": "b",
                "explanation": "Redis Sorted Sets are purpose-built for leaderboards: ZADD updates a score atomically in O(log N), and ZRANGE / ZREVRANGE retrieves the top-K players in O(log N + K) — both well under 5ms for 2M entries. Memcached has no native sorted data structure, so sorting in application code requires fetching all 2M scores each time, which is orders of magnitude slower. Redis Strings with INCR handle atomic increments but require a full scan or separate sorted index to build a leaderboard. Memcached's CAS approach stores the entire sorted list as one blob, causing massive write amplification on every score update."
            },
            "hints": [
                "Sorting 2M scores in application memory on every leaderboard read is not going to meet a 5ms SLA.",
                "Think about which system has a native data structure designed for maintaining a sorted set with O(log N) insert and O(log N + K) range retrieval.",
                "Redis Sorted Sets (ZADD/ZRANGE) are the canonical solution for real-time leaderboards — they maintain order automatically."
            ]
        },
        "Write-Through vs Write-Behind": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're building a banking transaction ledger. Every debit/credit must be durably persisted before the user receives a confirmation. Write throughput is modest at 500 writes/s. Which write strategy is appropriate?",
                "options": [
                    {"id": "a", "text": "Write-Behind: write to cache first and flush to DB asynchronously; confirm immediately to the user."},
                    {"id": "b", "text": "Write-Through: write to both cache and DB synchronously before confirming — guarantees durability."},
                    {"id": "c", "text": "Cache-Aside write: write only to DB, then invalidate cache; next read repopulates from DB."},
                    {"id": "d", "text": "Write-Behind with a persistent queue (Kafka): buffer writes and guarantee eventual durability via log replay."}
                ],
                "correctId": "b",
                "explanation": "Banking transactions require immediate durability — the user must not receive confirmation until the write is safely on disk. Write-Through achieves this by writing to both cache and DB synchronously. Write-Behind (option A) confirms before the DB write, creating a window where a cache crash loses the transaction permanently. With only 500 writes/s, the synchronous overhead of Write-Through is trivially manageable — there's no throughput pressure that would justify the durability risk of asynchronous writes. Option D adds a persistent queue but still confirms before DB commit."
            },
            "hints": [
                "The key constraint is 'durable before confirmation' — which strategy guarantees the DB write completes before the user sees success?",
                "Write-Behind confirms before the async DB flush — that's a data loss window in a financial system.",
                "Write-Through writes to DB synchronously before confirming. At 500 writes/s, the added latency is acceptable for a banking use case."
            ]
        },
        "Cache Stampede": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your homepage loads trending content from a cache key with a 60-second TTL. Every time the key expires, 500 concurrent requests simultaneously miss the cache and fire DB queries — spiking DB CPU to 100% for 3 seconds. Which technique best prevents this stampede?",
                "options": [
                    {"id": "a", "text": "Increase TTL to 10 minutes to reduce expiration frequency."},
                    {"id": "b", "text": "Use probabilistic early recomputation: each request has an increasing probability of refreshing the cache before expiry."},
                    {"id": "c", "text": "Distributed mutex lock: only one request recomputes the value; others wait for the lock and serve stale data briefly."},
                    {"id": "d", "text": "Shard the single cache key into 10 keys with staggered TTLs — at most 50 concurrent requests miss at once."}
                ],
                "correctId": "c",
                "explanation": "A distributed mutex (e.g., Redis SETNX) ensures only one request recomputes the hot key while all other concurrent requests either wait or serve the stale cached value — reducing the DB spike from 500 parallel queries to 1. Option A just delays the problem: when the 10-minute key expires, the same stampede occurs but with more total cached data at risk. Option B (XFetch/probabilistic early expiry) works well for isolated services but requires every request to run a probability check and can still cause races. Sharding (option D) reduces concurrency per shard but adds key management complexity and doesn't fully eliminate the miss surge."
            },
            "hints": [
                "The problem is N requests all missing simultaneously and all querying the DB at once — which technique serializes or prevents that fan-out?",
                "A lock allows only the first request to recompute; others can serve stale data instead of all hitting the DB.",
                "Distributed mutex (Redis SETNX / SET NX EX): first miss acquires the lock and recomputes; remaining requests serve stale until the fresh value is ready."
            ]
        },
        "Distributed Cache": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your Redis cluster stores 500GB of session data across 10 nodes. You need to add 2 more nodes to handle increased traffic. Which data distribution approach minimizes the number of cache keys that must be remapped during the expansion?",
                "options": [
                    {"id": "a", "text": "Modulo hashing (key % N): redistribute all keys since N changes from 10 to 12."},
                    {"id": "b", "text": "Consistent hashing with a virtual node ring: only ~1/12 of keys move when adding 2 nodes."},
                    {"id": "c", "text": "Random assignment: assign each new key to a random node; re-assign nothing during expansion."},
                    {"id": "d", "text": "Range-based partitioning: reassign key ranges from old nodes to new nodes proportionally."}
                ],
                "correctId": "b",
                "explanation": "Consistent hashing places both cache keys and nodes on a ring. When adding 2 nodes to a 10-node cluster, only the keys that fall between each new node and its predecessor need to move — approximately 500GB × (2/12) ≈ 83GB, or ~1/6 of total data. Modulo hashing remaps almost all keys because the hash function changes from key%10 to key%12, causing ~83% of 500GB to miss and reload from DB — a catastrophic cold-cache event. Random assignment causes unpredictable key location and requires a separate metadata store. Range partitioning requires moving large contiguous chunks and is complex to rebalance."
            },
            "hints": [
                "Modulo hashing recalculates all key assignments when N changes — how much data would need to move when going from 10 to 12 nodes?",
                "The goal is to minimize key movement. A ring-based approach only needs to reassign keys near the newly inserted nodes.",
                "Consistent hashing: adding 2 nodes to a 12-node ring moves only ~1/6 of keys. Modulo hashing moves ~83% of keys."
            ]
        }
    },

    "databases_storage": {
        "SQL vs NoSQL": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're building a fraud detection system that stores transaction records and needs to run complex multi-table JOIN queries across accounts, merchants, and transaction history. Write volume is 5,000 transactions/s and query patterns are unpredictable — analysts write ad-hoc SQL daily. Which storage system fits best?",
                "options": [
                    {"id": "a", "text": "MongoDB: store each transaction as a document with embedded account and merchant info to avoid JOINs."},
                    {"id": "b", "text": "Cassandra: distribute transaction records across nodes by account_id for high write throughput."},
                    {"id": "c", "text": "PostgreSQL: relational model with foreign keys, indexes, and full SQL support for ad-hoc analyst queries."},
                    {"id": "d", "text": "DynamoDB: single-table design with composite keys to model all access patterns without JOINs."}
                ],
                "correctId": "c",
                "explanation": "PostgreSQL wins because the problem is analyst-driven ad-hoc SQL with complex JOINs across multiple entities — exactly what relational databases are built for. MongoDB can avoid JOINs with embedding, but analysts still need a query language that supports arbitrary cross-collection aggregations, which MongoDB's aggregation pipeline handles poorly for truly unpredictable patterns. Cassandra and DynamoDB both require knowing access patterns upfront to design partition keys — ad-hoc queries that don't align with the partition key result in full-table scans. At 5,000 writes/s, PostgreSQL with connection pooling (PgBouncer) and proper indexing handles the load comfortably."
            },
            "hints": [
                "The key constraint is 'unpredictable ad-hoc SQL queries with multi-table JOINs' — which systems handle this natively?",
                "NoSQL databases like Cassandra and DynamoDB require known access patterns upfront. Ad-hoc queries against arbitrary columns are expensive.",
                "PostgreSQL's relational model with SQL, foreign keys, and indexes is purpose-built for complex, flexible queries across multiple tables."
            ]
        },
        "Database Sharding": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You shard a social network's user table across 8 shards by user_id % 8. A celebrity user has 50M followers. When users fetch the celebrity's profile, all reads hit the same shard, causing 10x higher CPU on that node vs others. Which approach best resolves this hot shard?",
                "options": [
                    {"id": "a", "text": "Re-shard to 16 nodes using user_id % 16 to distribute load more evenly."},
                    {"id": "b", "text": "Add a read replica for the hot shard and route celebrity profile reads to the replica."},
                    {"id": "c", "text": "Cache the celebrity profile in Redis with a 60-second TTL to absorb read traffic at the application layer."},
                    {"id": "d", "text": "Migrate the celebrity's row to a dedicated shard and store a forwarding pointer in the original shard."}
                ],
                "correctId": "c",
                "explanation": "Caching the celebrity profile in Redis directly addresses the hot-read pattern: 50M followers requesting the same static profile object is the ideal cache use case. With a 60-second TTL the cache absorbs virtually all read traffic, reducing shard load to near zero for those reads. Re-sharding to 16 nodes doubles infrastructure cost but the celebrity's row still maps to a single node — the hot shard problem persists. A read replica helps but adds replication lag and still couples reads to the hot DB cluster. A dedicated shard with forwarding adds operational complexity and requires all reads to do a two-hop lookup."
            },
            "hints": [
                "Re-sharding changes N, but the celebrity's data still maps to a single shard — does that solve the problem?",
                "The hot shard is caused by millions of reads for the same single row. Where else could you serve that row without hitting the database?",
                "A cache layer (Redis) with a 60s TTL absorbs celebrity profile reads at the app tier, reducing the hot shard to near zero reads."
            ]
        },
        "Replication": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your payment service uses a single PostgreSQL primary. Writes must never be lost. A network partition separates the primary from its replica for 30 seconds. During the partition, which replication mode keeps writes safe at the cost of some availability?",
                "options": [
                    {"id": "a", "text": "Asynchronous replication: primary commits immediately; replica catches up after partition heals."},
                    {"id": "b", "text": "Synchronous replication: primary waits for at least one replica to confirm WAL receipt before committing."},
                    {"id": "c", "text": "Semi-synchronous replication: primary waits for replica ACK only for writes above a configurable size threshold."},
                    {"id": "d", "text": "Multi-master replication: both nodes accept writes during the partition and reconcile conflicts after."}
                ],
                "correctId": "b",
                "explanation": "Synchronous replication guarantees zero data loss (RPO = 0): the primary refuses to commit until at least one replica acknowledges the WAL record. During the 30-second partition, the primary will block new writes — sacrificing availability — rather than committing to an unacknowledged state. This is the correct trade-off for a payment system where durability is non-negotiable. Asynchronous replication allows commits without replica ACK, so any writes made during the partition may be lost if the primary crashes before the replica catches up. Semi-synchronous is a compromise but can silently fall back to async. Multi-master creates conflict resolution complexity that's unacceptable in financial systems."
            },
            "hints": [
                "The constraint is 'writes must never be lost' — which replication mode blocks the commit until durability on another node is confirmed?",
                "Async replication ACKs the commit before the replica gets the data. If the primary crashes during the partition, those writes are gone.",
                "Synchronous replication: primary waits for WAL ACK from replica before committing — zero data loss, but writes block during partition."
            ]
        },
        "Indexing": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "An e-commerce database has an `orders` table with 500M rows. The most common query is: `SELECT * FROM orders WHERE user_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 20`. Write volume is low (1% of reads). Which index strategy best serves this query?",
                "options": [
                    {"id": "a", "text": "Single-column index on user_id only."},
                    {"id": "b", "text": "Single-column index on created_at only."},
                    {"id": "c", "text": "Composite index on (user_id, created_at DESC)."},
                    {"id": "d", "text": "Full-text index on the orders table for flexible search."}
                ],
                "correctId": "c",
                "explanation": "A composite index on (user_id, created_at DESC) satisfies the query entirely from the index: the leftmost column filters by user_id (equality), then the second column handles the range filter and ORDER BY in a single index scan — no sort step needed. A user_id-only index still requires fetching all of a user's orders and sorting them at query time. A created_at-only index would scan millions of recent rows across all users to find the right user_id — highly inefficient for point lookups. Since write volume is only 1%, the overhead of maintaining the composite index is negligible. The query is covered end-to-end by the composite index."
            },
            "hints": [
                "The query filters on user_id (equality) AND created_at (range), then sorts by created_at. Can a single-column index serve all three operations?",
                "A composite index (a, b) can satisfy equality on 'a' and range/sort on 'b' in one pass — exactly matching the query pattern.",
                "Composite index on (user_id, created_at DESC): filters by user_id, then scans the range in order — no separate sort needed."
            ]
        },
        "ACID vs BASE": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're building a shopping cart service for an e-commerce platform. Cart contents are per-user, updates are frequent (add/remove items every few seconds), and occasional 1-2 second staleness is acceptable. The system must stay available even during partial DB outages. Which consistency model fits?",
                "options": [
                    {"id": "a", "text": "ACID with serializable isolation: all cart updates are fully consistent transactions."},
                    {"id": "b", "text": "BASE with eventual consistency: updates propagate asynchronously; brief staleness is acceptable for availability."},
                    {"id": "c", "text": "ACID with read committed isolation: reads may see slightly stale data but writes are fully atomic."},
                    {"id": "d", "text": "Two-phase commit (2PC) across multiple DB nodes to guarantee cross-node cart consistency."}
                ],
                "correctId": "b",
                "explanation": "Shopping carts are the canonical BASE use case: high update frequency per user, tolerance for brief staleness, and availability requirement during outages. Amazon's Dynamo paper specifically used shopping carts to demonstrate BASE: a user adding an item must succeed even if a replica is unreachable, and a brief divergence (two versions of the cart) is resolved at read time via conflict resolution. ACID serializable (option A) sacrifices availability during partitions and adds unnecessary locking overhead for simple cart updates. Read committed ACID (option C) is a middle ground but still requires a consistent primary — no availability during outages. 2PC (option D) reduces availability further and adds latency."
            },
            "hints": [
                "The constraint is 'available during partial DB outages AND tolerates brief staleness' — this is describing the CAP theorem trade-off explicitly.",
                "Shopping carts don't need strict consistency — a 1-second stale view of items doesn't harm the user. What model prioritizes availability over strict consistency?",
                "BASE (Basically Available, Soft state, Eventually consistent) fits: DynamoDB or Cassandra with eventual consistency keeps the cart available during outages."
            ]
        },
        "Partitioning": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're partitioning a time-series events table (10TB, 1B rows) in PostgreSQL. The most common query pattern is: `WHERE tenant_id = ? AND event_time BETWEEN ? AND ?`. Most tenants are small, but 3 enterprise tenants generate 70% of all rows. Which partitioning strategy works best?",
                "options": [
                    {"id": "a", "text": "Range partition by event_time (monthly): partition pruning eliminates old months, but each partition still contains all tenants."},
                    {"id": "b", "text": "Hash partition by tenant_id (16 buckets): distributes rows evenly but hot tenants still hit the same bucket."},
                    {"id": "c", "text": "Composite partition: range by event_time (monthly), then sub-partition by tenant_id hash within each month."},
                    {"id": "d", "text": "List partition by tenant_id: give each of the 3 hot tenants their own partition; all others share one 'default' partition."}
                ],
                "correctId": "c",
                "explanation": "Composite partitioning combines the strengths of both strategies: range partitioning by event_time allows partition pruning for time-bound queries (eliminating irrelevant months), while sub-partitioning by tenant_id distributes rows within each time slice to avoid hot partitions. The query uses both tenant_id and event_time — a pure time partition still scans all tenants within the range, and a pure hash partition loses time-based pruning. List partitioning (option D) could isolate hot tenants but creates 'default' partition bloat and requires schema changes as tenants grow."
            },
            "hints": [
                "The query filters on both tenant_id and event_time — a single-dimension partition can only prune one of those filters.",
                "Range partitioning by time lets you drop old partitions. Partitioning by tenant isolates hot tenants. Can you combine both?",
                "Composite partition: range by event_time (prune old months) → sub-partition by tenant_id hash (isolate hot tenants within each month)."
            ]
        },
        "Connection Pooling": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "A Node.js API has 200 instances, each configured with a local connection pool of 20 PostgreSQL connections — 4,000 total connections. PostgreSQL max_connections is 500, connections above that are rejected. The DB CPU is only at 30% but services get 'too many connections' errors during traffic spikes. What's the most effective fix?",
                "options": [
                    {"id": "a", "text": "Increase PostgreSQL max_connections to 5,000 to match the application pool size."},
                    {"id": "b", "text": "Reduce each API instance's pool size from 20 to 2 connections."},
                    {"id": "c", "text": "Deploy PgBouncer in transaction-mode pooling in front of PostgreSQL, letting all API instances share a smaller set of DB connections."},
                    {"id": "d", "text": "Use a read replica to offload connections — route half the API instances to the replica."}
                ],
                "correctId": "c",
                "explanation": "PgBouncer in transaction-mode pooling multiplexes many application connections onto a few actual DB connections. 200 API instances × 20 connections = 4,000 client connections to PgBouncer, which maintains only ~100-200 real DB connections — well within the 500 limit. PostgreSQL itself spends ~5-10MB RAM per connection; raising max_connections to 5,000 (option A) would require 25-50GB of RAM just for connection overhead and degrades performance. Reducing pool size per instance (option B) reduces throughput per instance and may cause request queuing. Read replicas (option D) split connections but don't address the root pooling problem and introduce read-lag complexity."
            },
            "hints": [
                "The DB CPU is at 30% — the bottleneck isn't compute, it's connection count. Raising max_connections just shifts the memory bottleneck.",
                "The problem is 200 instances × 20 pool size = 4,000 connections. You need something between the app and DB that multiplexes those connections.",
                "PgBouncer transaction-mode pooling: all 4,000 app-side connections share ~100-200 actual DB connections — eliminates the 'too many connections' error."
            ]
        }
    },

    "networking_apis": {
        "REST vs GraphQL": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "A mobile app renders a user's home screen showing: profile photo, follower count, last 3 posts (with like counts), and top 2 recommended friends. With REST, this requires 4 separate API calls. Data fetching is the #1 complaint in user performance reviews. What's the best architectural fix?",
                "options": [
                    {"id": "a", "text": "Create a dedicated REST endpoint `GET /home-screen/{userId}` that aggregates all data server-side."},
                    {"id": "b", "text": "Switch to GraphQL: the client sends one query specifying exactly the fields it needs; the server resolves all sub-resources."},
                    {"id": "c", "text": "Batch the 4 REST calls client-side in parallel using Promise.all to reduce total latency."},
                    {"id": "d", "text": "Add HTTP/2 server push to proactively send all resources when the home screen is first requested."}
                ],
                "correctId": "b",
                "explanation": "GraphQL is specifically designed for this scenario: a single query fetches exactly the fields needed across multiple resource types (user, posts, recommendations) in one network round-trip, eliminating over-fetching and under-fetching. Option A (a custom BFF endpoint) also works but creates a tight coupling between mobile client requirements and server implementation — every UI change requires a backend deployment. GraphQL lets the client evolve its data needs independently. Parallel REST calls (option C) reduce wall-clock latency but still require 4 round-trips and typically over-fetch each resource. HTTP/2 push requires the server to predict what the client needs, which is fragile and has poor cache interaction."
            },
            "hints": [
                "The pain point is 4 separate API calls to load one screen — which technology lets the client specify exactly what it needs in a single request?",
                "REST's resource-oriented design makes it hard to aggregate data across multiple resources without custom endpoints. What was designed to solve this exact problem?",
                "GraphQL: one query to the GraphQL endpoint fetches profile + posts + recommendations in a single network round-trip, with no over-fetching."
            ]
        },
        "gRPC": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You have 50 microservices communicating internally at high throughput (100,000 RPC calls/s). Payload sizes are small (< 1KB). Services are written in Go, Python, and Java. Teams want strongly typed contracts with automatic client/server code generation. Which communication protocol fits best?",
                "options": [
                    {"id": "a", "text": "REST/JSON over HTTP/1.1: easy to debug with curl, widely supported across all three languages."},
                    {"id": "b", "text": "gRPC with Protocol Buffers over HTTP/2: binary serialization, multiplexing, and auto-generated stubs for all three languages."},
                    {"id": "c", "text": "GraphQL: strongly typed schema with SDL-generated clients and a single endpoint per service."},
                    {"id": "d", "text": "WebSockets: persistent connections reduce overhead for high-frequency service-to-service calls."}
                ],
                "correctId": "b",
                "explanation": "gRPC with Protocol Buffers is purpose-built for this use case: binary serialization makes payloads 3-10x smaller than JSON, HTTP/2 multiplexing allows concurrent RPCs on one connection (critical at 100K calls/s), and protoc generates strongly typed stubs for Go, Python, and Java automatically. REST/JSON (option A) is human-readable but JSON parsing overhead and lack of multiplexing become bottlenecks at 100K calls/s. GraphQL is designed for client-facing APIs with complex query needs, not high-throughput internal RPC. WebSockets handle bidirectional streaming but lack the structured RPC model (request-response, deadlines, cancellation, metadata) that gRPC provides."
            },
            "hints": [
                "At 100K RPC calls/s with sub-1KB payloads, serialization overhead and connection multiplexing matter. Which protocol minimizes both?",
                "JSON parsing is CPU-intensive at high throughput. Which protocol uses a binary wire format with automatic type-safe code generation across languages?",
                "gRPC + Protocol Buffers: binary encoding (10x smaller than JSON), HTTP/2 multiplexing, and auto-generated client stubs for Go/Python/Java."
            ]
        },
        "WebSockets": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're building a public dashboard showing live COVID-19 case counts that updates every 60 seconds. It has 500,000 concurrent viewers. Each update is a 200-byte JSON payload pushed to all users simultaneously. Which technology minimizes server-side connection overhead?",
                "options": [
                    {"id": "a", "text": "WebSockets: each viewer maintains a persistent bidirectional connection; server pushes updates directly."},
                    {"id": "b", "text": "Server-Sent Events (SSE): each viewer holds a unidirectional HTTP stream; server pushes events when data changes."},
                    {"id": "c", "text": "Long Polling: each viewer polls every 60 seconds and the server holds the response until an update is ready."},
                    {"id": "d", "text": "Short Polling: each viewer requests the latest count every 10 seconds via a standard GET request."}
                ],
                "correctId": "b",
                "explanation": "Server-Sent Events (SSE) is the optimal choice for this one-way push scenario. It's a lightweight HTTP-based protocol (reuses existing HTTP infrastructure including CDNs and proxies), has lower per-connection overhead than WebSockets (no upgrade handshake or frame overhead), and is natively supported by browsers with automatic reconnection. WebSockets (option A) add bidirectional overhead when you only need server-to-client push — at 500K connections, the extra memory per WebSocket connection adds up. Long polling creates thundering herds every 60 seconds when all connections simultaneously re-poll. Short polling at 10s with 500K clients generates 50K req/s of unnecessary load."
            },
            "hints": [
                "The data only flows one way — server to client. Do you need WebSocket's bidirectional capability for a pure server-push use case?",
                "SSE is a simpler HTTP-based protocol for server-to-client streaming. Compared to WebSockets, what's the overhead difference at 500K connections?",
                "SSE uses plain HTTP streaming (lower overhead than WebSocket upgrade), supports CDN proxying, and is sufficient for unidirectional push at scale."
            ]
        },
        "DNS": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your service `api.example.com` runs on AWS and uses an internal load balancer with an IP that changes when the LB is replaced. Your DNS TTL is 300 seconds. When the IP changes, users get connection errors for up to 5 minutes. How do you eliminate this 5-minute outage window?",
                "options": [
                    {"id": "a", "text": "Reduce DNS TTL to 30 seconds so IP changes propagate faster."},
                    {"id": "b", "text": "Use a CNAME record pointing `api.example.com` to the load balancer's DNS name; the LB's DNS stays stable even as its IP changes."},
                    {"id": "c", "text": "Switch to Route 53 health check routing: Route 53 detects the failed IP and switches to a healthy record within 10 seconds."},
                    {"id": "d", "text": "Add a second A record with the new IP before removing the old one, reducing the gap to < 1 TTL."}
                ],
                "correctId": "b",
                "explanation": "A CNAME to the load balancer's stable DNS hostname is the correct fix. AWS load balancers have a stable DNS name (e.g., `xxx.elb.amazonaws.com`) even as their underlying IPs rotate — the LB's DNS resolves to the current IP at query time with a short TTL that AWS manages automatically. An A record pointing to the LB's IP is fundamentally fragile. Reducing TTL to 30 seconds (option A) narrows the window but doesn't eliminate it — users who cached the old IP before the change still get 30 seconds of errors. Route 53 health checks (option C) help with failover but don't address IP instability of a single endpoint. Option D requires precise timing coordination."
            },
            "hints": [
                "The problem is that an A record binds you to a specific IP. What DNS record type lets you point to a hostname that resolves dynamically?",
                "AWS load balancers have stable DNS names but unstable IPs. Which record type references a hostname instead of an IP address?",
                "CNAME to the LB's DNS name: `api.example.com CNAME xxx.elb.amazonaws.com` — the LB's hostname always resolves to the current IP."
            ]
        },
        "API Gateway": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your API gateway handles 50,000 req/s. One backend microservice becomes slow (avg 8s response) during a DB migration. Within 2 minutes, all 1,000 gateway worker threads are blocked waiting on that service, and unrelated services become unreachable. Which API gateway feature prevents this cascade failure?",
                "options": [
                    {"id": "a", "text": "Rate limiting: cap requests to the slow service at 100 req/s to prevent thread exhaustion."},
                    {"id": "b", "text": "Request timeout with bulkhead isolation: set a 2-second timeout on the slow service and allocate it a fixed thread pool separate from other services."},
                    {"id": "c", "text": "JWT authentication caching: cache auth tokens to reduce upstream calls and free threads faster."},
                    {"id": "d", "text": "Response caching: serve cached responses for the slow service endpoints to bypass the slow backend."}
                ],
                "correctId": "b",
                "explanation": "Bulkhead isolation + timeout is the solution: a dedicated, bounded thread pool for the slow service ensures its slowness can only exhaust its own pool (e.g., 50 threads) without affecting the 950 threads serving other services. The 2-second timeout prevents threads from blocking indefinitely. Rate limiting (option A) reduces load on the slow service but doesn't stop threads from blocking — if 100 req/s × 8s = 800 threads are blocked at any time, the gateway is still saturated. JWT caching reduces auth overhead but doesn't address the blocking thread problem. Response caching requires fresh cached entries — during a migration, stale data may be unacceptable."
            },
            "hints": [
                "The cascade happens because a slow service monopolizes all available threads. Which pattern limits how many threads any single service can consume?",
                "Timeouts alone help but don't prevent one service from consuming all threads before the timeout fires. What pattern isolates resources per service?",
                "Bulkhead isolation: give the slow service its own fixed thread pool (e.g., 50 threads). A 2s timeout plus bulkhead = slow service affects only its pool."
            ]
        },
        "Load Balancer Types": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're load balancing WebSocket connections for a multiplayer game. Once a player connects, all messages for that session must go to the same backend server (stateful session). You have 20 backend servers. Which load balancer mode handles this correctly?",
                "options": [
                    {"id": "a", "text": "L4 (TCP) round-robin: distribute new TCP connections evenly across all 20 servers."},
                    {"id": "b", "text": "L7 (HTTP) with session affinity (sticky sessions): route requests from the same client to the same backend based on a cookie or IP hash."},
                    {"id": "c", "text": "L4 with least-connections: route each new connection to the server with the fewest active connections."},
                    {"id": "d", "text": "L7 with URL-path routing: route WebSocket upgrade requests to a dedicated WebSocket server pool."}
                ],
                "correctId": "b",
                "explanation": "Session affinity (sticky sessions) at L7 is necessary because WebSocket is stateful — once upgraded, all frames for a connection must reach the same server. An L7 load balancer can inspect the HTTP upgrade headers, set a session cookie, and consistently route the client back to the same backend. L4 round-robin distributes initial TCP connections evenly but has no mechanism to ensure reconnects hit the same server — if a client reconnects (e.g., mobile network switch), it may land on a different server and lose session state. L7 URL-path routing isolates WebSocket traffic but doesn't solve session persistence within the WebSocket pool."
            },
            "hints": [
                "WebSocket sessions are stateful — once connected, all traffic must reach the same server. Which load balancer level can track and enforce session affinity?",
                "L4 only sees TCP connections; it can't read cookies or HTTP headers. L7 operates at the HTTP layer. Which level can implement sticky sessions?",
                "L7 sticky sessions: LB reads or sets a cookie on the HTTP upgrade request, then consistently routes that client to the same backend server."
            ]
        },
        "SSL/TLS": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're deploying 50 microservices behind an API gateway. Internal service-to-service traffic flows over a private VPC. Your security team requires TLS for all external traffic (client → gateway) but debates whether internal traffic also needs TLS. Which TLS termination strategy balances security and performance?",
                "options": [
                    {"id": "a", "text": "Terminate TLS at the load balancer; forward plaintext HTTP to the API gateway and all internal services."},
                    {"id": "b", "text": "Terminate TLS at the API gateway; re-encrypt with TLS for each service-to-service call inside the VPC."},
                    {"id": "c", "text": "End-to-end TLS everywhere: client maintains TLS all the way to each backend microservice; the gateway acts as a TLS proxy."},
                    {"id": "d", "text": "Terminate TLS at the API gateway; use a service mesh (e.g., Istio mTLS) for encrypted service-to-service communication inside the VPC."}
                ],
                "correctId": "d",
                "explanation": "Terminating TLS at the API gateway + using a service mesh for internal mTLS is the best balance: external traffic is encrypted end-to-end from client to gateway, and internal traffic is encrypted via mutual TLS managed by the mesh sidecar — without requiring 50 teams to manually configure TLS certificates. Terminating at the LB and forwarding plaintext (option A) is only acceptable if the internal network is fully trusted; it violates the security team's concern about internal traffic. Option B re-encrypts service-to-service but requires each service to manage its own TLS cert rotation. End-to-end TLS to each microservice (option C) adds latency for 50 hops and forces the gateway to maintain 50 TLS sessions simultaneously."
            },
            "hints": [
                "You need TLS externally and the debate is about internal VPC traffic. Which approach handles internal encryption without burdening each microservice team?",
                "A service mesh handles mTLS between services automatically via sidecar proxies — no application code changes required.",
                "Terminate at the API gateway (external TLS done), then use Istio/Envoy mTLS sidecar injection for all internal service-to-service calls."
            ]
        }
    },

    "scalability_patterns": {
        "Horizontal vs Vertical Scaling": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your stateless REST API handles 10,000 req/s on a single 32-core server at 80% CPU. Load is expected to 5x over the next year. A single 128-core server costs $8,000/month; four 32-core servers cost $2,000/month each ($8,000 total). Which scaling approach gives better long-term economics and resilience?",
                "options": [
                    {"id": "a", "text": "Vertical scaling: upgrade to the 128-core server to handle 5x load without changing application architecture."},
                    {"id": "b", "text": "Horizontal scaling: add three more 32-core servers behind a load balancer for the same cost with better fault tolerance."},
                    {"id": "c", "text": "Vertical scaling first, then horizontal: max out the single server before introducing distributed complexity."},
                    {"id": "d", "text": "Migrate to serverless functions to auto-scale without managing servers at all."}
                ],
                "correctId": "b",
                "explanation": "Horizontal scaling is clearly better here: four 32-core servers at the same total cost ($8,000/month) deliver 4x the capacity of one server, provide fault tolerance (no single point of failure), and enable rolling deployments. The API is explicitly stateless, so horizontal scaling adds no architectural complexity. Vertical scaling to 128 cores buys you 4x capacity at the same price but zero redundancy — if the server goes down, the entire service is unavailable. Scaling vertically first ignores that the same cost buys you horizontal scale now with immediate availability benefits. Serverless is a valid long-term option but requires architectural changes and cold-start latency analysis."
            },
            "hints": [
                "The API is stateless — running multiple identical instances behind a load balancer is straightforward. What's the availability difference between one large server and four smaller ones at the same cost?",
                "At the same price, four 32-core servers give you 128 total cores AND no single point of failure. What does one 128-core server give you?",
                "Horizontal: 4 × 32-core servers = same cost, 4x capacity, fault-tolerant. One 128-core server = same capacity, single point of failure."
            ]
        },
        "Rate Limiting": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your payment API allows 10 requests per second per merchant. You need to allow short bursts (up to 20 requests in 1 second) but prevent sustained abuse over a 1-minute window. Which rate limiting algorithm best fits this requirement?",
                "options": [
                    {"id": "a", "text": "Fixed window counter: count requests in each 1-second bucket; reset at the boundary."},
                    {"id": "b", "text": "Token bucket: tokens accumulate at 10/s up to a max burst capacity of 20; each request consumes one token."},
                    {"id": "c", "text": "Sliding window log: record every request timestamp; reject if more than 10 requests in any rolling 1-second window."},
                    {"id": "d", "text": "Leaky bucket: process requests at a fixed 10/s output rate; excess requests wait in a queue of depth 20."}
                ],
                "correctId": "b",
                "explanation": "Token bucket directly models the stated requirement: it accumulates tokens at 10/s (steady-state rate), capped at 20 (burst capacity), and deducts one per request. A merchant can burst 20 requests immediately if tokens are available, but cannot sustain that rate — the bucket drains faster than it fills. Fixed window (option A) allows double the rate at window boundaries: a merchant can send 10 requests at t=0.9s and 10 more at t=1.1s, yielding 20 requests in 200ms with no burst cap. Sliding window log is memory-intensive (stores every timestamp) and enforces strict 1s windows without explicit burst allowance. Leaky bucket smooths output at a fixed rate — it absorbs bursts into a queue rather than allowing genuine bursts through."
            },
            "hints": [
                "The requirement explicitly allows bursts (up to 20) but limits sustained rate (10/s). Which algorithm has a separate 'burst capacity' parameter?",
                "Fixed window has a boundary problem: 20 requests in 200ms straddling a window boundary isn't caught. Which algorithm uses accumulated 'tokens' for bursting?",
                "Token bucket: tokens accumulate at 10/s up to a burst cap of 20. Bursts are allowed (depletes tokens fast), but sustained high rate isn't (tokens run out)."
            ]
        },
        "Circuit Breaker": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your order service calls a shipping service. Over 30 seconds, 80% of calls to shipping fail with timeouts (avg 10s). Your order service has 200 threads; all are blocked waiting on shipping, making orders completely unavailable. The circuit breaker is still in CLOSED state. What should happen next?",
                "options": [
                    {"id": "a", "text": "Increase the timeout threshold from 10s to 30s to give shipping more time to recover."},
                    {"id": "b", "text": "The circuit breaker should trip to OPEN state, immediately returning errors to callers without waiting for shipping."},
                    {"id": "c", "text": "Add retry logic: retry each failed call 3 times before considering it a failure."},
                    {"id": "d", "text": "Scale up the order service thread pool from 200 to 2,000 to absorb the blocked threads."}
                ],
                "correctId": "b",
                "explanation": "The circuit breaker should trip OPEN: when the failure rate exceeds a threshold (e.g., >50% over 30s), the circuit opens and immediately rejects all calls to shipping with an error — no waiting, no thread blocking. This frees the 200 order threads instantly and allows the order service to fail fast and potentially return partial responses or queue orders for retry. Increasing timeout (option A) makes each blocked thread hold a connection even longer, worsening the thread exhaustion. Retries (option C) amplify load on the already-failing shipping service — 3 retries × 200 threads × 10s = catastrophic. Scaling threads (option D) treats the symptom: 2,000 threads still block for 10s each, just hitting the shipping service 10x harder."
            },
            "hints": [
                "80% failure rate over 30 seconds — the circuit breaker's failure threshold has clearly been exceeded. What does an OPEN circuit do?",
                "An OPEN circuit breaker doesn't call the downstream service at all — it immediately returns an error. How does that help the blocked threads?",
                "Circuit breaker trips OPEN: fails fast without blocking threads, freeing order service capacity while shipping recovers."
            ]
        },
        "Backpressure": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your image processing service consumes from a queue at 100 images/s max. An upstream upload service produces 500 images/s during peak hours. After 10 minutes, the queue has 240,000 unprocessed images and is growing. Which backpressure mechanism prevents unbounded queue growth?",
                "options": [
                    {"id": "a", "text": "Increase consumer instances from 1 to 5 to match the 500 images/s production rate."},
                    {"id": "b", "text": "Cap the queue depth at 10,000 items; reject new uploads with HTTP 429 when the queue is full."},
                    {"id": "c", "text": "Apply load shedding on the consumer: drop the oldest queued images when queue depth exceeds 50,000."},
                    {"id": "d", "text": "Add a second queue to buffer overflow items; drain the overflow queue during off-peak hours."}
                ],
                "correctId": "b",
                "explanation": "Capping queue depth and returning HTTP 429 to producers is the canonical backpressure mechanism: it propagates the capacity signal upstream, allowing the upload service to slow down (retry with exponential backoff, show users a 'try again' message). At 500 in/100 out, you'd need 5x the consumers to match throughput — but that assumes you can scale compute 5x instantly. A bounded queue with HTTP 429 is a more robust steady-state solution. Load shedding (option C) drops data permanently, which is unacceptable for paid user uploads. Adding a second overflow queue (option D) just defers the problem — the overflow queue will also grow unboundedly during sustained peak."
            },
            "hints": [
                "Backpressure means signaling the producer to slow down when the consumer can't keep up. Which option propagates that signal upstream?",
                "HTTP 429 (Too Many Requests) tells the upload service to back off. This is the backpressure signal. What happens to the queue when producers slow down?",
                "Bounded queue + HTTP 429: when queue hits 10,000, reject new items. Producers see 429 and apply exponential backoff — queue stabilizes."
            ]
        },
        "Auto-scaling": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your video transcoding workers process jobs from a queue. Jobs arrive in bursts at unpredictable times. CPU usage stays low even when the queue has 10,000 pending jobs (workers are I/O-bound waiting on storage). Scaling on CPU keeps workers at 1 instance even with a huge backlog. Which metric should trigger auto-scaling?",
                "options": [
                    {"id": "a", "text": "CPU utilization: scale out when average CPU > 70% across existing workers."},
                    {"id": "b", "text": "Memory utilization: scale out when average memory > 80%."},
                    {"id": "c", "text": "Queue depth (SQS ApproximateNumberOfMessagesVisible): scale out when queue depth exceeds a threshold per worker."},
                    {"id": "d", "text": "Request latency: scale out when p99 API response time exceeds 2 seconds."}
                ],
                "correctId": "c",
                "explanation": "Queue depth is the correct scaling signal for queue-based workers. The target metric is queue_depth / num_workers — when this ratio grows (more jobs per worker), scale out. CPU and memory are irrelevant here because I/O-bound workers spend most of their time waiting for storage, not computing. Scaling on CPU would never trigger despite 10,000 pending jobs. Request latency is a useful metric for API services but doesn't apply to async queue workers. AWS Auto Scaling with a custom CloudWatch metric on SQS ApproximateNumberOfMessagesVisible is the standard pattern for this architecture — target e.g., 100 messages per worker."
            },
            "hints": [
                "CPU is low even with a big backlog — the workers are I/O-bound. CPU-based scaling won't help. What metric actually reflects how much work is waiting?",
                "For queue consumers, the work waiting is measured by queue depth, not CPU. If queue_depth / num_workers is high, you need more workers.",
                "Scale on SQS queue depth: target ~100 messages per worker. More messages per worker = scale out. This directly reflects processing backlog."
            ]
        },
        "Database Read Replicas": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your analytics dashboard runs heavy aggregate queries (30-second query time) directly against your primary PostgreSQL. These queries cause primary CPU to spike to 95%, degrading write performance for your main application. Reads from the dashboard can tolerate up to 5-second stale data. What's the right solution?",
                "options": [
                    {"id": "a", "text": "Add a query result cache in Redis: cache dashboard results with a 60-second TTL."},
                    {"id": "b", "text": "Route dashboard queries to a read replica with async replication; replica lag is typically < 1s under normal load."},
                    {"id": "c", "text": "Optimize the slow queries with better indexes and query rewrites to reduce primary CPU."},
                    {"id": "d", "text": "Shard the primary database to distribute read load across multiple primaries."}
                ],
                "correctId": "b",
                "explanation": "A read replica is the precise solution: the primary handles all writes while the replica serves read-heavy analytical queries. Since the replica uses async replication (typically < 1s lag), it easily satisfies the 5-second staleness requirement. The primary CPU returns to normal because the 30-second analytical queries run on the replica. Redis caching (option A) helps for repeated queries returning the same result, but complex analytics with varied parameters are poor cache candidates and require cache invalidation logic. Query optimization (option C) is always good hygiene but doesn't fundamentally separate the workloads — a faster 5s query still spikes primary CPU if run frequently. Sharding adds write complexity without addressing the read workload problem."
            },
            "hints": [
                "The root problem is read workload competing with writes on the primary. How do you physically separate these two workloads?",
                "The dashboard can tolerate 5-second staleness — async replication typically delivers < 1s lag. Which pattern offloads reads to a separate node?",
                "Read replica: primary takes all writes, replica takes all dashboard reads. Async replication keeps replica < 1s behind — well within the 5s tolerance."
            ]
        }
    },

    "system_design_classics": {
        "URL Shortener": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your URL shortener generates 500 new short codes per second and must guarantee global uniqueness. You have 10 app servers. A sequential counter approach requires a central counter service. Which ID generation strategy eliminates the central counter bottleneck while guaranteeing uniqueness?",
                "options": [
                    {"id": "a", "text": "UUID v4: generate a random 128-bit UUID on each app server; encode to base62 for the short code."},
                    {"id": "b", "text": "Range-based ID allocation: each app server pre-allocates a block of 10,000 IDs from a central counter; generates IDs locally within its range."},
                    {"id": "c", "text": "MD5 hash of the long URL: take the first 7 characters as the short code."},
                    {"id": "d", "text": "Timestamp + server ID: combine current millisecond timestamp with the server's 4-bit ID."}
                ],
                "correctId": "b",
                "explanation": "Range-based allocation eliminates the per-request central counter bottleneck: each server contacts the counter only once per 10,000 IDs (every 20 seconds at 500/s per server), then generates IDs locally from its pre-allocated range — guaranteeing uniqueness with near-zero coordination overhead. UUID v4 (option A) is 128 bits — too long to encode as a human-readable 7-character short code without truncation, which reintroduces collision risk. MD5 of the URL (option C) produces collisions if two URLs share the same hash prefix, requiring collision resolution. Timestamp + server ID (option D) generates 14 bits of uniqueness (1ms resolution × 10 servers), which overflows at 10 IDs/ms per server."
            },
            "hints": [
                "A central counter becomes a bottleneck at 500/s. Which approach contacts the counter rarely instead of on every ID generation?",
                "Pre-allocating a block of IDs per server means each server generates 10,000 unique IDs locally before needing another central call.",
                "Range allocation: server grabs IDs [100001–110000] from counter, generates 10,000 codes locally, then fetches the next block — minimal coordination."
            ]
        },
        "Chat System": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "WhatsApp-style chat: users send messages that must be delivered exactly once, in order, even if the recipient is offline for hours. Messages are typically < 2KB. Read/write ratio is roughly 1:1 (every message is read ~once). Which storage solution best fits message history?",
                "options": [
                    {"id": "a", "text": "PostgreSQL: store messages in a relational table with (conversation_id, message_id) composite primary key."},
                    {"id": "b", "text": "Cassandra: partition by conversation_id, cluster by message_id (monotonic); append-only write pattern matches Cassandra's strengths."},
                    {"id": "c", "text": "Redis: store message lists in Redis sorted sets, keyed by conversation_id, with TTL-based expiry for old messages."},
                    {"id": "d", "text": "S3: store each message as a JSON object; use S3 Select to query by conversation_id."}
                ],
                "correctId": "b",
                "explanation": "Cassandra is the standard choice for chat message storage at scale (used by Discord, Facebook Messenger). The access pattern maps perfectly: partition by conversation_id (co-locates a conversation's messages on one node) and cluster by message_id / timestamp (enables range scans in order). Cassandra's append-only write model handles the high write throughput with low latency. PostgreSQL (option A) works at small scale but suffers from write amplification and lock contention on a hot messages table at billions of messages. Redis (option C) is memory-limited — persistent storage of billions of messages is cost-prohibitive; TTL expiry loses message history. S3 (option D) is cheap but has high latency per object and lacks efficient range queries within a conversation."
            },
            "hints": [
                "The access pattern is 'get all messages for conversation X, in order, starting from message Y'. Which database natively models this as a partitioned, ordered set?",
                "Cassandra's partition key groups data on the same node; the clustering key defines sort order within the partition. How does that map to conversations and messages?",
                "Cassandra: partition_key=conversation_id, clustering_key=message_id ASC — range scans within a partition retrieve messages in order with millisecond latency."
            ]
        },
        "News Feed": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Instagram-style news feed: User A has 50M followers. When A posts a photo, it must appear in all followers' feeds. Fan-out on write (pre-compute feeds) pushes 50M feed updates per post. Fan-out on read (compute at read time) scans 50M following relationships per feed load. With 10M posts/day and 500M daily active users, which strategy is most viable?",
                "options": [
                    {"id": "a", "text": "Fan-out on write for all users: pre-compute and push every post to all followers' feed caches immediately."},
                    {"id": "b", "text": "Fan-out on read for all users: compute each user's feed dynamically by querying recent posts from everyone they follow."},
                    {"id": "c", "text": "Hybrid: fan-out on write for regular users (< 10,000 followers); fan-out on read for celebrity users (> 10,000 followers)."},
                    {"id": "d", "text": "Ranked feed only: compute feeds using a ML ranking model at read time; cache ranked results for 30 seconds."}
                ],
                "correctId": "c",
                "explanation": "The hybrid approach is how Instagram and Twitter actually solve this. Fan-out on write for normal users (< 10K followers) keeps read latency low — feeds are pre-computed in cache. But for celebrities with 50M followers, fan-out on write is untenable: 50M cache writes per post × 10M celebrity posts/day would overwhelm the write pipeline. Instead, celebrity posts are fetched at read time and merged with the pre-computed feed for regular followees. Pure fan-out on write (option A) fails for celebrities. Pure fan-out on read (option B) fails for users following many active accounts — assembling a feed from 1,000 accounts' recent posts in real time requires 1,000 DB reads per feed load. Pure ranking (option D) doesn't resolve the fan-out problem."
            },
            "hints": [
                "Pure fan-out on write fails for celebrities (50M writes/post). Pure fan-out on read fails at scale (1,000 DB reads per feed). Can you apply each strategy where it works?",
                "Regular users: pre-compute is cheap (< 10K writes/post). Celebrities: too expensive to pre-compute. What if you detect celebrity accounts and handle them differently?",
                "Hybrid: pre-compute feeds for regular users (fan-out on write), fetch celebrity posts at read time and merge — best of both worlds."
            ]
        },
        "Notification System": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your notification service sends 10M push notifications per minute. Some notifications are time-critical (friend request accepted, message received — must deliver in < 2 seconds). Others are marketing promotions that can deliver within 30 minutes. A single queue with 10M msgs/min is causing 5-minute delivery delays for urgent notifications. Which architecture best differentiates delivery SLAs?",
                "options": [
                    {"id": "a", "text": "Single high-throughput queue: increase consumer parallelism to clear the queue faster for all notifications."},
                    {"id": "b", "text": "Priority queue: assign priority scores to each message; high-priority messages jump the queue."},
                    {"id": "c", "text": "Two separate queues: a high-priority queue (urgent notifications, dedicated consumers) and a low-priority queue (promotions, shared consumers)."},
                    {"id": "d", "text": "Batch promotions: collect marketing notifications and send in hourly batches rather than one-by-one."}
                ],
                "correctId": "c",
                "explanation": "Two dedicated queues is the cleanest solution: urgent notifications enter a small, fast queue with dedicated consumers that have no competition — latency is determined only by the volume of urgent messages (much lower than 10M/min). Marketing promotions use a separate high-throughput queue with best-effort delivery. A single faster queue (option A) still mixes workloads — 9.9M marketing notifications will always compete with 100K urgent ones. True priority queues (option B) are not natively supported by most message brokers (Kafka, SQS) at scale; implementations often have 'priority inversion' issues under load. Hourly batching (option D) helps marketing throughput but doesn't give urgent notifications a dedicated fast path."
            },
            "hints": [
                "The urgent notifications are delayed by 9.9M marketing messages in the same queue. What's the simplest way to ensure urgent messages have their own processing path?",
                "If urgent and marketing messages compete for the same consumer threads, urgency can't be guaranteed. Isolation is the key.",
                "Two queues: urgent → dedicated consumers (sub-second processing), marketing → shared consumers (best-effort). Isolation guarantees the 2s SLA for urgent."
            ]
        },
        "Rate Limiter": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You enforce a rate limit of 100 requests per minute per user across 5 API servers. A user makes 20 requests to each of the 5 servers in 60 seconds — 100 requests total. With local in-memory counters on each server, no server exceeds its 20-request local count, so no requests are blocked. The user effectively gets 100 requests unchallenged. How do you fix this?",
                "options": [
                    {"id": "a", "text": "Increase local limit per server to 100; allow users to burst to 500 total across 5 servers."},
                    {"id": "b", "text": "Use sticky sessions: route each user's requests to the same server so local counting is accurate."},
                    {"id": "c", "text": "Use a centralized Redis counter with INCR and EXPIRE: all servers atomically increment and check the same key per user per window."},
                    {"id": "d", "text": "Implement rate limiting at the load balancer layer only, before requests reach any server."}
                ],
                "correctId": "c",
                "explanation": "A centralized Redis counter is the standard solution for distributed rate limiting: each server calls INCR on `user:{id}:minute:{window}` and checks if the result exceeds 100. Redis processes INCR atomically, so there are no race conditions across servers. The EXPIRE command sets the window TTL automatically. Sticky sessions (option B) solve the distributed counting problem but create hot-spot servers for active users and break when servers are added or restarted. Raising the local limit (option A) just increases the rate-limit ceiling — it doesn't enforce a global limit. Load balancer rate limiting (option D) works but requires stateful LB configuration per user, which most LBs don't support natively at the per-user level."
            },
            "hints": [
                "Local counters don't see each other's state. To enforce a global limit across 5 servers, where must the counter live?",
                "A shared data store that all servers can atomically read-and-increment solves the distributed counting problem. Which tool is typically used for this?",
                "Redis INCR on a shared key: all 5 servers increment the same counter. When it hits 100, all servers reject further requests — global enforcement."
            ]
        }
    },

    "cloud_infrastructure": {
        "Containers vs Serverless": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're deploying a background job that processes incoming webhook events from a payment provider. Events arrive at an average rate of 5/minute but burst to 200/minute for 30-second windows during paydays. Processing each event takes < 500ms. You want to minimize idle infrastructure costs. Which compute model fits best?",
                "options": [
                    {"id": "a", "text": "Kubernetes Deployment with HPA: run 2 pods at baseline, auto-scale to 20 pods during bursts based on queue depth."},
                    {"id": "b", "text": "AWS Lambda (serverless): triggered by SQS; scales from 0 to 200 concurrent executions in seconds, charges only per invocation."},
                    {"id": "c", "text": "EC2 reserved instance: provision a single m5.large to handle average load; right-size for cost."},
                    {"id": "d", "text": "ECS Fargate with scheduled scaling: pre-scale to 20 tasks at payday windows using a cron-based scaling policy."}
                ],
                "correctId": "b",
                "explanation": "Lambda is ideal for this workload: bursty, short-duration (< 500ms), event-driven, and low average throughput. Lambda scales from 0 to 200 concurrent executions in seconds and charges only for the milliseconds of compute used — perfect when events arrive only 5/minute 95% of the time. The idle cost is essentially zero. Kubernetes HPA (option A) takes 2-3 minutes to scale pods — too slow for a 30-second burst window. EC2 reserved instance (option C) charges 24/7 regardless of utilization — massive waste at 5 events/minute average. ECS Fargate with scheduled scaling requires predicting when paydays occur and doesn't handle unexpected burst patterns gracefully."
            },
            "hints": [
                "The workload is bursty, short-duration, and mostly idle. Which model charges only for actual compute used and scales to zero when idle?",
                "Kubernetes HPA takes minutes to spin up pods — can it handle a 30-second burst window? What scales in seconds with zero idle cost?",
                "Lambda: triggered by SQS, scales to 200 concurrent in seconds, zero cost at idle. Perfect for bursty, < 500ms, event-driven workloads."
            ]
        },
        "Service Mesh": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You have 40 microservices. Every service team independently implements: TLS between services, retry logic with exponential backoff, request tracing, and circuit breakers — each in their own way, in 3 different languages (Go, Python, Java). Code duplication is a maintenance burden. Which approach standardizes cross-cutting concerns without changing application code?",
                "options": [
                    {"id": "a", "text": "Create a shared internal library (SDK) in each language that all teams import for cross-cutting concerns."},
                    {"id": "b", "text": "Deploy a service mesh (Istio/Linkerd) with sidecar proxies: inject an Envoy proxy alongside each service to handle TLS, retries, tracing, and circuit breaking."},
                    {"id": "c", "text": "Centralize all cross-cutting logic in the API gateway: implement retry, TLS, tracing at the ingress layer."},
                    {"id": "d", "text": "Mandate a single language (Go) for all new services to reduce the SDK maintenance surface."}
                ],
                "correctId": "b",
                "explanation": "A service mesh with sidecar proxies solves this at the infrastructure layer — zero application code changes required. Each service gets an Envoy sidecar injected automatically (via Kubernetes admission webhook), which handles mTLS, retries, circuit breaking, and distributed tracing transparently. Shared SDKs (option A) must be maintained in 3 languages, require all teams to upgrade on releases, and still leave behavior inconsistencies across versions. Centralizing in the API gateway (option C) only covers north-south (external) traffic — east-west service-to-service calls still need per-service implementation. Mandating a single language (option D) is a 12-24 month migration that doesn't solve today's problem and has organizational resistance."
            },
            "hints": [
                "The problem is 3 languages × 4 concerns = 12 library implementations to maintain. Is there an approach that handles cross-cutting concerns outside the application code entirely?",
                "A sidecar proxy runs as a co-process next to each service. It intercepts all network traffic and applies policies — the app doesn't know it exists.",
                "Service mesh (Istio + Envoy): inject sidecar into each pod. mTLS, retries, circuit breakers, and tracing happen at the proxy layer — zero app code changes."
            ]
        },
        "CI/CD Pipeline": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your team deploys a payment service 10 times per day. Each deployment takes 8 minutes (build + test + deploy). A bug was introduced in a deploy 2 hours ago and is affecting 15% of payment transactions. You need to restore service in under 5 minutes. Which CI/CD capability enables the fastest recovery?",
                "options": [
                    {"id": "a", "text": "Re-run the full CI pipeline from the last known-good commit — 8 minutes to build and re-deploy."},
                    {"id": "b", "text": "Rollback to the previous container image tag already stored in the container registry — swaps the deployment in < 1 minute."},
                    {"id": "c", "text": "Hotfix branch: push a fix commit, run the full CI pipeline, and deploy — 15 minutes total."},
                    {"id": "d", "text": "Feature flag: disable the buggy feature flag to stop the bad code path — takes < 30 seconds."}
                ],
                "correctId": "d",
                "explanation": "Feature flags provide the fastest recovery (< 30 seconds) when the bug is behind a flag — no build, no deploy, no downtime. This is the ideal first response. However, if the bug is not behind a feature flag, the next best option is rolling back the container image (option B): the previous image is already built and stored in the registry, so Kubernetes can roll back with `kubectl rollout undo` in under 1 minute — well within the 5-minute SLA. Options A and C involve re-running CI, which takes 8-15 minutes. In a real incident, the correct sequence is: feature flag disable → if not applicable, container rollback. The question's best answer is D if feature flags are in use; in practice, option B is the most common fallback."
            },
            "hints": [
                "You need recovery in < 5 minutes. A full CI pipeline rebuild takes 8 minutes — that's already over budget. Which options avoid a rebuild entirely?",
                "Container registries store all previously deployed image tags. 'Rolling back' in Kubernetes means pointing the deployment to the previous tag — no build needed.",
                "Feature flag: flip a config value to disable the bad code path — < 30 seconds, no deploy. If no flag exists, container image rollback is next: < 1 minute."
            ]
        },
        "Monitoring & Alerting": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your API's p99 latency spikes to 8 seconds for 3 minutes at 2am, then returns to normal. CPU, memory, and error rate metrics show no anomalies. On-call engineer wakes up to 47 latency alerts but by the time they investigate, everything looks fine. This is a recurring pattern 3x/week. Which monitoring change reduces alert fatigue while catching real incidents?",
                "options": [
                    {"id": "a", "text": "Raise the alert threshold from p99 > 2s to p99 > 10s to reduce false positives."},
                    {"id": "b", "text": "Switch to a multi-condition alert: page only when p99 > 2s AND error rate > 1% AND duration > 5 minutes."},
                    {"id": "c", "text": "Use anomaly detection: alert when latency deviates > 3 standard deviations from the hourly baseline for the same time window."},
                    {"id": "d", "text": "Disable nighttime alerting and rely on morning review of dashboards."}
                ],
                "correctId": "b",
                "explanation": "Multi-condition alerting eliminates the false positive: the nightly latency spikes are transient (< 3 minutes) and don't correlate with errors — they're likely a batch job or cron. By requiring BOTH sustained high latency (> 5 minutes) AND elevated error rate, the alert fires only for incidents that actually affect users. Raising the threshold (option A) might miss real incidents where latency is 8s but stays below 10s. Anomaly detection (option C) is powerful but requires historical data to establish baselines, may still trigger on the recurring pattern, and is harder to explain to stakeholders. Disabling night alerts (option D) allows real incidents to go undetected for hours."
            },
            "hints": [
                "The spikes are transient (3 min) and don't cause errors. A single-metric alert fires on every spike. What if you required multiple conditions to be true simultaneously?",
                "Real user-impacting incidents typically show correlated signals: high latency + errors + duration. A transient latency blip with no errors is probably not a real incident.",
                "Multi-condition: page only when p99 > 2s AND error_rate > 1% AND sustained > 5 min. The nightly spikes fail all three conditions simultaneously."
            ]
        },
        "Blue-Green Deployment": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "You're releasing a new version of your API that includes a breaking database schema migration (column renamed). You need zero downtime and the ability to instantly roll back if the new version is buggy. Which deployment strategy handles both the schema migration and rollback requirement?",
                "options": [
                    {"id": "a", "text": "Blue-green deployment with a shared database: switch traffic from old (blue) to new (green) instantly; rollback by switching back."},
                    {"id": "b", "text": "Expand-contract migration + blue-green: add the new column (expand), deploy new code reading both columns, migrate data, drop old column (contract)."},
                    {"id": "c", "text": "Canary release: route 5% of traffic to the new version with the renamed column; monitor for errors before full rollout."},
                    {"id": "d", "text": "Maintenance window: take the service offline, apply the migration, deploy the new version, then re-enable traffic."}
                ],
                "correctId": "b",
                "explanation": "Expand-contract (also called parallel change) is the only approach that safely handles a breaking schema change with zero downtime AND rollback capability. Step 1: add the new column alongside the old one (expand — both versions can run simultaneously). Step 2: deploy new app code that reads/writes both columns. Step 3: migrate existing data to the new column. Step 4: after confirming success, drop the old column (contract). Blue-green with a shared DB (option A) creates a problem: if you roll back to blue, the old code can't read the renamed column. Canary (option C) has the same schema incompatibility issue — old and new code running concurrently on an incompatible schema. Maintenance window (option D) has downtime."
            },
            "hints": [
                "The tricky constraint is a breaking schema change (renamed column) + the ability to roll back. If you rename the column and then roll back, what does the old code see?",
                "Old and new code must be able to run simultaneously during rollout. That means the DB schema must be compatible with BOTH versions at the same time.",
                "Expand-contract: add new_column alongside old_column (both exist), deploy new code using new_column, migrate data, then drop old_column — schema is always backward-compatible."
            ]
        },
        "Infrastructure as Code": {
            "question_type": "mcq",
            "level_tag": "mid",
            "content": {
                "scenario": "Your team uses Terraform to manage AWS infrastructure. A developer manually modified a security group rule in the AWS console to unblock a debugging session, then forgot to update the Terraform code. On the next `terraform apply`, Terraform will overwrite the manual change and re-block the debugging port. Which practice prevents manual drift from causing incidents?",
                "options": [
                    {"id": "a", "text": "Run `terraform apply` infrequently to minimize the chance of overwriting manual changes."},
                    {"id": "b", "text": "Enable AWS Config with drift detection: alert when any resource deviates from its Terraform-managed state."},
                    {"id": "c", "text": "Add the security group rule to Terraform code immediately after making manual changes; enforce via code review."},
                    {"id": "d", "text": "Use Terraform's `lifecycle { ignore_changes }` block to prevent Terraform from managing the security group rules."}
                ],
                "correctId": "c",
                "explanation": "Immediately codifying manual changes is the correct practice — it closes the drift window within minutes and keeps Terraform as the source of truth. The root fix is a cultural/process one: make a rule that manual changes must be matched in Terraform within the same session (or PR), enforced by code review. AWS Config drift detection (option B) is a useful safety net but only detects drift after the fact — it doesn't prevent the next `terraform apply` from overwriting. Applying infrequently (option A) extends the drift window and delays legitimate infrastructure updates — the opposite of a healthy CI/CD practice. `ignore_changes` (option D) permanently removes that resource from Terraform management, defeating the purpose of IaC."
            },
            "hints": [
                "The problem is that Terraform doesn't know about the manual change. When is the right time to update the Terraform code to match?",
                "Drift detection catches the problem after it occurs. Codifying the change immediately prevents the problem from existing.",
                "Codify immediately: update the Terraform code and commit it right after the manual change. Terraform applies will then reflect the intended state, not overwrite it."
            ]
        }
    }
}


def inject_mcqs():
    counts = {}
    for domain_slug, topics in MCQ_MAP.items():
        filepath = os.path.join(DATA_DIR, f"{domain_slug}.json")
        with open(filepath, 'r') as f:
            data = json.load(f)

        injected = 0
        for topic_obj in data['topics']:
            topic_name = topic_obj['topic']
            if topic_name in topics:
                mcq = topics[topic_name]
                # Verify no existing MCQ for this topic
                existing_mcq = [q for q in topic_obj['questions'] if q['question_type'] == 'mcq']
                if existing_mcq:
                    print(f"  SKIP {domain_slug}/{topic_name} — MCQ already exists")
                    continue
                topic_obj['questions'].append(mcq)
                injected += 1

        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        counts[domain_slug] = injected
        print(f"✓ {domain_slug}: injected {injected} MCQs")

    print(f"\nTotal: {sum(counts.values())} MCQs injected across {len(counts)} domains")


if __name__ == '__main__':
    inject_mcqs()
