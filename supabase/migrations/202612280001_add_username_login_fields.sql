alter table public.profiles
  add column if not exists username text,
  add column if not exists must_change_password boolean not null default true;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

comment on column public.profiles.username is 'Nome de usuário usado no acesso ao KTOQUE; não é credencial de autenticação.';
comment on column public.profiles.must_change_password is 'Quando verdadeiro, o aplicativo exige troca da senha no próximo acesso.';
