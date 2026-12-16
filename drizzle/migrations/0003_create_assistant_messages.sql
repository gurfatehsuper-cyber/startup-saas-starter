CREATE TABLE public.assistant_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX assistant_messages_conversation_idx
  ON public.assistant_messages (user_id, property_id, created_at, id);
CREATE INDEX assistant_messages_property_id_idx
  ON public.assistant_messages (property_id);

GRANT SELECT, INSERT, DELETE ON public.assistant_messages TO authenticated;
GRANT ALL ON public.assistant_messages TO service_role;

ALTER TABLE public.assistant_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own assistant messages"
  ON public.assistant_messages FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Users can add their own assistant messages"
  ON public.assistant_messages FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.properties
      WHERE properties.id = property_id
        AND properties.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can delete their own assistant messages"
  ON public.assistant_messages FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));