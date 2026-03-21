-- Add 'staff' to level_tag check constraint for L6+/Staff+ level questions
ALTER TABLE public.questions
  DROP CONSTRAINT questions_level_tag_check,
  ADD CONSTRAINT questions_level_tag_check
    CHECK (level_tag IN ('universal', 'mid', 'senior', 'staff'));
