-- Trust only goes up (Dec 2026).
--  * No nightly decay and no demotion: the trust-decay cron job is removed and
--    trust_decay() is a no-op (kept so run_trust_decay() still resolves).
--  * Faster thresholds: 2->10, 3->30, 4->60, 5->100, 6->140 (src/lib/trust.ts LEVELS).
-- Existing companions keep their level and points; with the lower thresholds
-- many will climb on their next message.

do $$
begin
  if exists (select 1 from cron.job where jobname = 'trust-decay') then
    perform cron.unschedule('trust-decay');
  end if;
end $$;

create or replace function ally_private.trust_decay() returns void
language plpgsql set search_path = '' as $$
begin
  -- Intentionally empty: trust never decays and levels never drop.
  return;
end $$;

create or replace function ally_private.trust_threshold(p_level int) returns int
language sql immutable set search_path = '' as $$
  select case p_level when 2 then 10 when 3 then 30 when 4 then 60 when 5 then 100 when 6 then 140 else 0 end
$$;

-- Nothing is below its threshold any more, so the demotion clock is cleared.
update public.companions set below_since = null where below_since is not null;
