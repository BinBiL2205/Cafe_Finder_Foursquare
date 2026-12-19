-- Cafe Finder: skema database (jalankan di Supabase → SQL Editor)

create table if not exists public.cafes (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null check (char_length(name) between 1 and 120),
  area            text not null check (char_length(area) between 1 and 80),
  address         text,
  lat             double precision not null check (lat between -90 and 90),
  lng             double precision not null check (lng between -180 and 180),
  min_price_idr   integer not null check (min_price_idr >= 0),
  -- Murah < 30rb, Sedang 30rb–60rb, Premium > 60rb (selalu konsisten dengan min_price_idr)
  price_tier      text generated always as (
                    case when min_price_idr < 30000 then 'murah'
                         when min_price_idr <= 60000 then 'sedang'
                         else 'premium' end
                  ) stored,
  has_wifi        boolean not null default false,
  wifi_note       text,
  outlet          text not null default 'limited' check (outlet in ('many','limited','none')),
  noise           text not null default 'moderate' check (noise in ('quiet','moderate','loud')),
  has_ac          boolean not null default false,
  has_outdoor     boolean not null default false,
  has_musholla    boolean not null default false,
  has_parking     boolean not null default false,
  -- {"mon":"08:00-22:00", ..., "sun":null}; jam tutup <= jam buka berarti lewat tengah malam
  opening_hours   jsonb,
  google_maps_url text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.cafe_photos (
  id          uuid primary key default gen_random_uuid(),
  cafe_id     uuid not null references public.cafes(id) on delete cascade,
  url         text not null,
  alt         text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists cafe_photos_cafe_id_idx on public.cafe_photos (cafe_id, sort_order);
create index if not exists cafes_area_idx on public.cafes (lower(area));

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists cafes_set_updated_at on public.cafes;
create trigger cafes_set_updated_at before update on public.cafes
  for each row execute function public.set_updated_at();

-- Keamanan: tabel hanya diakses lewat API (service role). Tanpa policy = anon/authenticated ditolak.
alter table public.cafes       enable row level security;
alter table public.cafe_photos enable row level security;

-- Pencarian + filter + jarak Haversine (km) dalam satu query.
-- Tanpa lat/lng: urut nama. Dengan lat/lng: urut jarak terdekat.
create or replace function public.search_cafes(
  p_search         text default null,
  p_area           text default null,
  p_price_tier     text default null,
  p_max_min_price  integer default null,
  p_has_wifi       boolean default null,
  p_outlet         text default null,
  p_noise          text default null,
  p_facilities     text[] default '{}',
  p_lat            double precision default null,
  p_lng            double precision default null,
  p_limit          integer default 20
) returns jsonb
language sql stable
set search_path = public
as $$
  select coalesce(jsonb_agg(r.obj order by r.dist nulls last, r.nm), '[]'::jsonb)
  from (
    select
      to_jsonb(c) || jsonb_build_object(
        'distance_km', d.dist,
        'cover_photo', (select p.url from cafe_photos p
                         where p.cafe_id = c.id
                         order by p.sort_order, p.created_at limit 1)
      ) as obj,
      d.dist,
      c.name as nm
    from cafes c
    cross join lateral (
      select case
        when p_lat is null or p_lng is null then null::double precision
        else round((6371 * 2 * asin(least(1, sqrt(
               power(sin(radians(c.lat - p_lat) / 2), 2)
               + cos(radians(p_lat)) * cos(radians(c.lat))
                 * power(sin(radians(c.lng - p_lng) / 2), 2)
             ))))::numeric, 2)::double precision
      end as dist
    ) d
    where (p_search is null or c.name ilike '%' || p_search || '%' or c.area ilike '%' || p_search || '%')
      and (p_area is null or lower(c.area) = lower(p_area))
      and (p_price_tier is null or c.price_tier = p_price_tier)
      and (p_max_min_price is null or c.min_price_idr <= p_max_min_price)
      and (p_has_wifi is null or c.has_wifi = p_has_wifi)
      and (p_outlet is null or c.outlet = p_outlet)
      and (p_noise is null or c.noise = p_noise)
      and (coalesce(p_facilities, '{}') <@ array_remove(array[
            case when c.has_ac       then 'ac'       end,
            case when c.has_outdoor  then 'outdoor'  end,
            case when c.has_musholla then 'musholla' end,
            case when c.has_parking  then 'parking'  end
          ]::text[], null))
    order by d.dist nulls last, c.name
    limit greatest(1, least(coalesce(p_limit, 20), 50))
  ) r
$$;

revoke execute on function public.search_cafes(text,text,text,integer,boolean,text,text,text[],double precision,double precision,integer)
  from public, anon, authenticated;
grant execute on function public.search_cafes(text,text,text,integer,boolean,text,text,text[],double precision,double precision,integer)
  to service_role;

-- Bucket foto (publik untuk dibaca; upload lewat dashboard/service role)
insert into storage.buckets (id, name, public)
values ('cafe-photos', 'cafe-photos', true)
on conflict (id) do nothing;
