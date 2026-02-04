# Supabase Setup Guide

## 1. Project Creation
1. Go to [Supabase Dashboard](https://supabase.com/dashboard).
2. Create a new project.
3. Note your `Project URL` and `API Key (anon/public)`.

## 2. Environment Variables
Create a file named `.env.local` in the root of your project and add the following:

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

## 3. Auth Providers Setup (Social Login)
In Supabase Dashboard > Authentication > Providers:

### Google
1. Enable **Google**.
2. Client ID/Secret: Get from [Google Cloud Console](https://console.cloud.google.com/).
3. Authorized Redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`

### Kakao (카카오)
1. Enable **Kakao**.
2. REST API Key / Admin Key: Get from [Kakao Developers](https://developers.kakao.com/).
3. Set Redirect URI in Kakao: `https://<your-project>.supabase.co/auth/v1/callback`

### Naver (네이버)
1. Enable **Naver** (if available in list or use generic OIDC/Workaround, usually built-in now).
2. Client ID/Secret: Get from [Naver Developers](https://developers.naver.com/).
3. Set Callback URL in Naver: `https://<your-project>.supabase.co/auth/v1/callback`

## 4. Database Setup (Reservation Logic)
Run this SQL in Supabase SQL Editor to create a table that tracks who signed up (reserved).

```sql
-- Create a table for public profiles
create table profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text,
  provider text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS)
alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

-- Trigger to automatically create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, provider)
  values (new.id, new.email, new.raw_app_meta_data->>'provider');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

## 5. Deployment
We recommend Vercel.
1. Push this code to GitHub.
2. Import project in Vercel.
3. Add the Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, etc.) in Vercel settings.
