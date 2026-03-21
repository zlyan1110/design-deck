-- Add unique constraint on topics(domain_id, name) for seed script upsert
alter table public.topics
  add constraint topics_domain_id_name_key unique (domain_id, name);
