-- ============================================================================
-- get_session_attendees — attendee list for the active-session page
--
-- Problem: SessionActivePage read `attendances` directly. The "att read" RLS
-- policy only allows `user_id = auth.uid() OR is_pengurus()`, so a pengajar in
-- a session (including the first teacher) only ever saw their own row in
-- "Daftar Kehadiran".
--
-- Why not widen the RLS policy (the unapplied draft 0019 did): attendance rows
-- carry scan_in_location / scan_out_location (GPS). Widening SELECT would let
-- every co-attendee read every other teacher's coordinates.
--
-- Instead: a SECURITY DEFINER RPC that returns only what the list shows
-- (name, scan times, late status) and only to session participants. The "att
-- read" policy stays strict.
--
-- Caller must be one of:
--   - pengurus
--   - the session's first teacher
--   - a pengajar who has an attendance row in this session
-- ============================================================================

create or replace function public.get_session_attendees(p_session_id uuid)
returns table (
    attendance_id uuid,
    user_id uuid,
    name text,
    scan_in_time timestamptz,
    scan_out_time timestamptz,
    is_late boolean,
    late_minutes int
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
    v_user uuid := auth.uid();
begin
    if v_user is null then
        raise exception 'not authenticated';
    end if;

    if not (
        public.is_pengurus()
        or exists (
            select 1 from public.sessions s
            where s.id = p_session_id and s.first_teacher_id = v_user
        )
        or exists (
            select 1 from public.attendances a
            where a.session_id = p_session_id and a.user_id = v_user
        )
    ) then
        raise exception 'Anda bukan peserta sesi ini';
    end if;

    return query
        select a.id, a.user_id, u.name, a.scan_in_time, a.scan_out_time, a.is_late, a.late_minutes
        from public.attendances a
        join public.users u on u.id = a.user_id
        where a.session_id = p_session_id
        order by a.scan_in_time asc nulls last;
end;
$$;

revoke all on function public.get_session_attendees(uuid) from public, anon;
grant execute on function public.get_session_attendees(uuid) to authenticated;
