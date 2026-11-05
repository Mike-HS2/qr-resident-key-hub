ALTER TABLE public.properties ALTER COLUMN visitor_requires_approval SET DEFAULT false;
UPDATE public.properties SET visitor_requires_approval = false WHERE visitor_requires_approval;
UPDATE public.visitor_passes SET status = 'scheduled' WHERE status = 'pending';
ALTER TABLE public.profiles ALTER COLUMN account_status SET DEFAULT 'active';
UPDATE public.profiles SET account_status = 'active' WHERE account_status = 'pending';