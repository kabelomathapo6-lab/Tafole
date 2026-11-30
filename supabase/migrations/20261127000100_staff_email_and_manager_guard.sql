-- Show who is who in the staff list, and never let a restaurant lose its last manager.

alter table public.staff_profiles add column email text;

-- Fill in emails for accounts that already exist (the demo accounts).
update public.staff_profiles p
   set email = u.email
  from auth.users u
 where u.id = p.user_id and p.email is null;

-- Blocks demoting, moving or deleting a restaurant's only manager. Runs as its owner so it can
-- count managers regardless of who is asking. When a whole restaurant is deleted the restaurant row
-- is already gone, so its staff can be removed with it.
create function public.staff_profiles_protect_last_manager() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'manager'
     and (tg_op = 'DELETE' or new.role <> 'manager' or new.restaurant_id <> old.restaurant_id) then
    if exists (select 1 from public.restaurants r where r.id = old.restaurant_id)
       and not exists (
         select 1 from public.staff_profiles s
          where s.restaurant_id = old.restaurant_id
            and s.role = 'manager'
            and s.user_id <> old.user_id
       ) then
      raise exception 'A restaurant needs at least one manager.' using errcode = '23514';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create trigger staff_profiles_protect_last_manager
  before update or delete on public.staff_profiles
  for each row execute function public.staff_profiles_protect_last_manager();

revoke execute on function public.staff_profiles_protect_last_manager() from public, anon, authenticated;
