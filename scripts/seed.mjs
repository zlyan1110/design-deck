/**
 * Seed script: imports question bank JSON files from data/ into Supabase.
 *
 * Usage:
 *   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SECRET_KEY=xxx node scripts/seed.mjs
 *
 * Uses the service_role key (not anon key) to bypass RLS for data insertion.
 * Run this AFTER the migration has been applied.
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: Missing required environment variables in .env.local:");
  if (!supabaseUrl) console.error("  NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) — your Supabase project URL");
  if (!supabaseKey) console.error("  SUPABASE_SECRET_KEY — service_role key from Supabase Dashboard > Settings > API");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  // Find all JSON files in data/
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith(".json"));

  if (files.length === 0) {
    console.error("No JSON files found in data/ directory.");
    process.exit(1);
  }

  console.log(`Found ${files.length} question bank file(s).\n`);

  let totalTopics = 0;
  let totalQuestions = 0;

  for (const file of files) {
    const raw = readFileSync(join(DATA_DIR, file), "utf-8");
    const data = JSON.parse(raw);

    const domainName = data.domain;
    const domainSlug = data.domain_slug;

    console.log(`--- ${domainName} (${file}) ---`);

    // Upsert domain
    const { data: domain, error: domainErr } = await supabase
      .from("domains")
      .upsert({ name: domainName, slug: domainSlug }, { onConflict: "slug" })
      .select()
      .single();

    if (domainErr) {
      console.error(`  Error upserting domain: ${domainErr.message}`);
      continue;
    }

    for (const topicData of data.topics) {
      // Upsert topic
      const { data: topic, error: topicErr } = await supabase
        .from("topics")
        .upsert(
          {
            domain_id: domain.id,
            name: topicData.topic,
            knowledge_brief: topicData.knowledge_brief,
            difficulty_level: topicData.difficulty_level || "mid",
          },
          { onConflict: "domain_id,name", ignoreDuplicates: false }
        )
        .select()
        .single();

      if (topicErr) {
        // If upsert fails (no unique constraint on domain_id,name), try insert
        const { data: insertedTopic, error: insertErr } = await supabase
          .from("topics")
          .insert({
            domain_id: domain.id,
            name: topicData.topic,
            knowledge_brief: topicData.knowledge_brief,
            difficulty_level: topicData.difficulty_level || "mid",
          })
          .select()
          .single();

        if (insertErr) {
          console.error(
            `  Error inserting topic "${topicData.topic}": ${insertErr.message}`
          );
          continue;
        }

        var topicId = insertedTopic.id;
      } else {
        var topicId = topic.id;
      }

      totalTopics++;

      // Insert questions
      const questions = topicData.questions.map((q) => ({
        topic_id: topicId,
        question_type: q.question_type,
        level_tag: q.level_tag,
        content: q.content,
        hints: q.hints || [],
        is_active: true,
      }));

      // Replace existing questions for this topic (idempotent + FK-safe).
      // Questions referenced by session_answers (a NOT-NULL, no-cascade FK)
      // cannot be deleted, so we DEACTIVATE those (preserving session history)
      // and DELETE the rest before inserting the fresh, corrected set.
      const { data: existingQs } = await supabase
        .from("questions")
        .select("id")
        .eq("topic_id", topicId);
      const existingIds = (existingQs || []).map((q) => q.id);

      if (existingIds.length > 0) {
        const { data: refRows } = await supabase
          .from("session_answers")
          .select("question_id")
          .in("question_id", existingIds);
        const referenced = new Set((refRows || []).map((r) => r.question_id));
        const toDeactivate = existingIds.filter((id) => referenced.has(id));
        const toDelete = existingIds.filter((id) => !referenced.has(id));

        if (toDeactivate.length > 0) {
          await supabase
            .from("questions")
            .update({ is_active: false })
            .in("id", toDeactivate);
        }
        if (toDelete.length > 0) {
          await supabase.from("questions").delete().in("id", toDelete);
        }
      }

      const { error: qErr } = await supabase
        .from("questions")
        .insert(questions);

      if (qErr) {
        console.error(
          `  Error inserting questions for "${topicData.topic}": ${qErr.message}`
        );
      } else {
        totalQuestions += questions.length;
        console.log(
          `  ${topicData.topic}: ${questions.length} questions inserted`
        );
      }
    }
  }

  console.log(
    `\nDone! Seeded ${totalTopics} topics and ${totalQuestions} questions.`
  );
}

seed().catch(console.error);
