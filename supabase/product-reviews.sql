create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id integer not null check (product_id > 0),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Cliente',
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_reviews_one_per_user unique (product_id, user_id)
);

alter table public.product_reviews
  add column if not exists author_name text not null default 'Cliente';
update public.product_reviews as review
set author_name = case
  when nullif(trim(user_data.raw_user_meta_data ->> 'full_name'), '') is not null then
    case
      when array_length(regexp_split_to_array(trim(user_data.raw_user_meta_data ->> 'full_name'), '[[:space:]]+'), 1) > 1 then
        split_part(trim(user_data.raw_user_meta_data ->> 'full_name'), ' ', 1) || ' ' ||
        upper(left(split_part(trim(user_data.raw_user_meta_data ->> 'full_name'), ' ',
          array_length(regexp_split_to_array(trim(user_data.raw_user_meta_data ->> 'full_name'), '[[:space:]]+'), 1)), 1)) || '.'
      else split_part(trim(user_data.raw_user_meta_data ->> 'full_name'), ' ', 1)
    end
  else 'Cliente'
end
from auth.users as user_data
where user_data.id = review.user_id
  and review.author_name = 'Cliente';

create index if not exists product_reviews_product_created_idx
  on public.product_reviews (product_id, created_at desc);

alter table public.product_reviews enable row level security;
drop policy if exists "Anyone can read product reviews" on public.product_reviews;
create policy "Anyone can read product reviews" on public.product_reviews
  for select using (true);
drop policy if exists "Users can insert own product reviews" on public.product_reviews;
create policy "Users can insert own product reviews" on public.product_reviews
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own product reviews" on public.product_reviews;
create policy "Users can update own product reviews" on public.product_reviews
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.product_reviews to anon, authenticated;
grant insert, update on public.product_reviews to authenticated;
