CREATE TABLE public.ai_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  property_name text NOT NULL,
  inputs jsonb NOT NULL,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_reports_user_created_idx ON public.ai_reports (user_id, created_at DESC);
CREATE INDEX ai_reports_property_id_idx ON public.ai_reports (property_id);

GRANT SELECT, INSERT, DELETE ON public.ai_reports TO authenticated;
GRANT ALL ON public.ai_reports TO service_role;

ALTER TABLE public.ai_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their own reports" ON public.ai_reports
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE POLICY "Users create reports for their own properties" ON public.ai_reports
  FOR INSERT TO authenticated WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users delete their own reports" ON public.ai_reports
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);