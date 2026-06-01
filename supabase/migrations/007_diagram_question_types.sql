-- Add diagramming interaction types: 'wireup' (tap-to-connect architecture graph)
-- and 'failure' (tap the components affected when a node dies).
ALTER TABLE public.questions
  DROP CONSTRAINT questions_question_type_check,
  ADD CONSTRAINT questions_question_type_check
    CHECK (question_type IN ('concept', 'duel', 'ordering', 'matching', 'mcq', 'wireup', 'failure'));
