-- Tire store schema. MONEY: every amount is an INTEGER in TOMAN. Gateways that need Rial get amount*10 in the edge function only.
create extension if not exists pgcrypto;

create type tire_kind as enum ('passenger','truck');
create type order_status as enum ('pending_payment','paid','processing','ready_to_ship','shipped','delivered','cancelled','returned');
create type payment_status as enum ('unpaid','paid','failed','refunded');
create type app_role as enum ('super_admin','admin','content_manager','order_manager');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, mobile text unique, is_blocked boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table user_roles (
  user_id uuid references auth.users on delete cascade, role app_role not null,
  created_at timestamptz not null default now(), primary key (user_id, role));
create table brands (
  id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null,
  logo_url text, country text, is_iranian boolean not null default false, is_active boolean not null default true,
  sort_order int not null default 0, created_at timestamptz not null default now());
create table categories (
  id uuid primary key default gen_random_uuid(), kind tire_kind not null, name text not null, slug text unique not null,
  sort_order int not null default 0, is_active boolean not null default true);
create table products (
  id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null,
  brand_id uuid not null references brands, category_id uuid references categories, kind tire_kind not null,
  model text, description text,
  price int not null check (price >= 0), sale_price int check (sale_price is null or (sale_price >= 0 and sale_price <= price)),
  rating numeric(2,1) not null default 4.5, sold_count int not null default 0,
  is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on products (kind, is_active); create index on products (brand_id); create index on products (created_at desc);
create table product_images (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  url text not null, sort_order int not null default 0);
create index on product_images (product_id);
create table tire_specifications (
  product_id uuid primary key references products on delete cascade,
  width int, aspect_ratio int, rim_diameter numeric(4,1), size_label text not null,
  load_index text, speed_rating text, country text, dot_date text,
  season text, vehicle_type text, position text, usage_type text, tread_depth numeric(3,1), extra jsonb not null default '{}');
create index on tire_specifications (size_label);
create table inventory (
  product_id uuid primary key references products on delete cascade,
  quantity int not null default 0 check (quantity >= 0), low_stock_threshold int not null default 8, updated_at timestamptz not null default now());
create table inventory_transactions (
  id bigint generated always as identity primary key, product_id uuid not null references products,
  delta int not null, reason text not null, order_id uuid, actor uuid, balance_after int, created_at timestamptz not null default now());
create index on inventory_transactions (product_id, created_at desc);
create table addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  title text, recipient text not null, mobile text not null, province text not null, city text not null,
  address text not null, postal_code text not null, is_default boolean not null default false, created_at timestamptz not null default now());
create index on addresses (user_id);
create table carts (id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users on delete cascade, updated_at timestamptz not null default now());
create table cart_items (
  cart_id uuid references carts on delete cascade, product_id uuid references products on delete cascade,
  quantity int not null check (quantity > 0), primary key (cart_id, product_id));
create table shipping_methods (
  id uuid primary key default gen_random_uuid(), name text not null, cost int not null default 0 check (cost >= 0),
  free_over int, eta_text text, destinations text[], is_active boolean not null default true, sort_order int not null default 0);
create table coupons (
  id uuid primary key default gen_random_uuid(), code text unique not null, type text not null check (type in ('percent','fixed')),
  value int not null check (value > 0), min_purchase int not null default 0, max_discount int,
  usage_limit int, used_count int not null default 0, expires_at timestamptz, is_active boolean not null default true,
  created_at timestamptz not null default now());
create table orders (
  id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity (start with 100100) unique,
  user_id uuid not null references auth.users, status order_status not null default 'pending_payment',
  payment_status payment_status not null default 'unpaid',
  subtotal int not null, discount int not null default 0, shipping_cost int not null default 0, tax int not null default 0, total int not null check (total >= 0),
  coupon_id uuid references coupons, shipping_method_id uuid references shipping_methods,
  ship_name text not null, ship_mobile text not null, ship_province text, ship_city text, ship_address text not null, ship_postal text not null,
  tracking_code text, estimated_delivery text, customer_note text, internal_note text, stock_deducted boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on orders (user_id, created_at desc); create index on orders (status); create index on orders (created_at desc);
create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  product_id uuid not null references products, title text not null, size_label text, unit_price int not null, quantity int not null check (quantity > 0), line_total int not null);
create index on order_items (order_id);
create table payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders, gateway text not null,
  amount int not null, status text not null default 'initiated' check (status in ('initiated','paid','failed','cancelled')),
  authority text unique, ref_id text, card_pan text, verified_at timestamptz, created_at timestamptz not null default now());
create index on payments (order_id);
create table payment_transactions (
  id bigint generated always as identity primary key, payment_id uuid references payments, order_id uuid references orders,
  gateway text, event text not null, request jsonb, response jsonb, created_at timestamptz not null default now());
create table coupon_usages (
  id uuid primary key default gen_random_uuid(), coupon_id uuid not null references coupons, order_id uuid not null unique references orders,
  user_id uuid not null, discount int not null, created_at timestamptz not null default now());
create table invoices (
  id uuid primary key default gen_random_uuid(), order_id uuid unique not null references orders,
  invoice_number bigint generated always as identity (start with 5000), issued_at timestamptz not null default now());
create table order_status_history (
  id bigint generated always as identity primary key, order_id uuid not null references orders on delete cascade,
  status order_status not null, note text, actor uuid, created_at timestamptz not null default now());
create index on order_status_history (order_id);
create table site_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table banners (
  id uuid primary key default gen_random_uuid(), title text not null, subtitle text, image_url text, link text,
  position text not null default 'home', is_active boolean not null default true, sort_order int not null default 0);
create table blog_posts (
  id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, excerpt text, content text,
  cover_url text, is_published boolean not null default true, created_at timestamptz not null default now());
create table faqs (id uuid primary key default gen_random_uuid(), question text not null, answer text not null, sort_order int not null default 0, is_active boolean not null default true);
create table audit_logs (
  id bigint generated always as identity primary key, actor uuid, action text not null, entity text, entity_id text, details jsonb, created_at timestamptz not null default now());

-- ===== helpers =====
create or replace function has_role(r app_role[]) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from user_roles where user_id = auth.uid() and (role = any(r) or role = 'super_admin')) $$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select has_role(array['admin']::app_role[]) $$;
create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from user_roles where user_id = auth.uid()) $$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, mobile) values (new.id, new.raw_user_meta_data->>'full_name', nullif(new.raw_user_meta_data->>'mobile',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create or replace function touch_updated() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger t_products before update on products for each row execute function touch_updated();
create trigger t_orders before update on orders for each row execute function touch_updated();
create trigger t_profiles before update on profiles for each row execute function touch_updated();

-- status history + audit
create or replace function log_order_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into order_status_history (order_id, status, actor) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger t_order_status after insert or update on orders for each row execute function log_order_status();

create or replace function audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and is_staff() then
    insert into audit_logs (actor, action, entity, entity_id, details)
    values (auth.uid(), tg_op, tg_table_name, coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'key')),
      jsonb_build_object('new', case when tg_op <> 'DELETE' then to_jsonb(new) end, 'old', case when tg_op <> 'INSERT' then to_jsonb(old) end));
  end if;
  return coalesce(new, old);
end $$;
create trigger a_products after insert or update or delete on products for each row execute function audit_trigger();
create trigger a_orders after update on orders for each row execute function audit_trigger();
create trigger a_coupons after insert or update or delete on coupons for each row execute function audit_trigger();
create trigger a_settings after insert or update or delete on site_settings for each row execute function audit_trigger();
create trigger a_roles after insert or update or delete on user_roles for each row execute function audit_trigger();
create trigger a_shipping after insert or update or delete on shipping_methods for each row execute function audit_trigger();

-- admin stock adjustment (transaction-safe, logged)
create or replace function admin_adjust_stock(p_product uuid, p_delta int, p_reason text) returns int
language plpgsql security definer set search_path = public as $$
declare v_new int;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  insert into inventory (product_id, quantity) values (p_product, 0) on conflict do nothing;
  update inventory set quantity = quantity + p_delta, updated_at = now() where product_id = p_product returning quantity into v_new;
  if v_new < 0 then raise exception 'موجودی نمی‌تواند منفی شود'; end if;
  insert into inventory_transactions (product_id, delta, reason, actor, balance_after) values (p_product, p_delta, coalesce(p_reason,'manual'), auth.uid(), v_new);
  return v_new;
end $$;

-- price helper
create or replace function effective_price(p products) returns int language sql immutable as $$ select coalesce(p.sale_price, p.price) $$;

-- coupon computation (server-side only)
create or replace function compute_coupon(p_code text, p_subtotal int, p_user uuid) returns table (coupon_id uuid, discount int)
language plpgsql security definer set search_path = public as $$
declare c coupons; d int;
begin
  select * into c from coupons where upper(code) = upper(p_code) and is_active;
  if not found then raise exception 'کد تخفیف نامعتبر است'; end if;
  if c.expires_at is not null and c.expires_at < now() then raise exception 'کد تخفیف منقضی شده است'; end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then raise exception 'سقف استفاده از این کد تکمیل شده است'; end if;
  if p_subtotal < c.min_purchase then raise exception 'حداقل مبلغ خرید برای این کد % تومان است', c.min_purchase; end if;
  d := case when c.type = 'percent' then (p_subtotal * least(c.value,100)) / 100 else c.value end;
  if c.max_discount is not null then d := least(d, c.max_discount); end if;
  d := least(d, p_subtotal);
  return query select c.id, d;
end $$;
create or replace function preview_coupon(p_code text, p_subtotal int) returns int language sql security definer set search_path = public as
$$ select discount from compute_coupon(p_code, p_subtotal, auth.uid()) $$;

-- Create pending order. Prices/stock are read from DB; client totals are ignored.
create or replace function place_order(p_items jsonb, p_shipping_method uuid, p_coupon text, p_name text, p_mobile text,
  p_province text, p_city text, p_address text, p_postal text, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); it jsonb; pr products; inv int; sp tire_specifications;
  v_sub int := 0; v_disc int := 0; v_ship int := 0; v_tax int := 0; v_total int; v_oid uuid; v_cid uuid; sm shipping_methods; v_taxrate numeric := 0; v_lines jsonb := '[]'; q int;
begin
  if v_uid is null then raise exception 'ابتدا وارد حساب کاربری شوید'; end if;
  if (select is_blocked from profiles where id = v_uid) then raise exception 'حساب شما مسدود است'; end if;
  if p_name is null or length(trim(p_name)) < 3 then raise exception 'نام گیرنده نامعتبر است'; end if;
  if p_mobile !~ '^09[0-9]{9}$' then raise exception 'شماره موبایل نامعتبر است'; end if;
  if p_postal !~ '^[0-9]{10}$' then raise exception 'کد پستی باید ۱۰ رقم باشد'; end if;
  if length(coalesce(p_address,'')) < 10 then raise exception 'آدرس کامل‌تر وارد کنید'; end if;
  if jsonb_array_length(p_items) = 0 then raise exception 'سبد خرید خالی است'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    q := (it->>'quantity')::int;
    if q is null or q < 1 or q > 100 then raise exception 'تعداد نامعتبر است'; end if;
    select * into pr from products where id = (it->>'product_id')::uuid and is_active;
    if not found then raise exception 'محصول موجود نیست'; end if;
    select quantity into inv from inventory where product_id = pr.id;
    if coalesce(inv,0) < q then raise exception 'موجودی «%» کافی نیست (موجود: %)', pr.title, coalesce(inv,0); end if;
    select * into sp from tire_specifications where product_id = pr.id;
    v_sub := v_sub + effective_price(pr) * q;
    v_lines := v_lines || jsonb_build_object('pid', pr.id, 'title', pr.title, 'size', sp.size_label, 'price', effective_price(pr), 'q', q);
  end loop;
  if p_coupon is not null and length(trim(p_coupon)) > 0 then
    select c.coupon_id, c.discount into v_cid, v_disc from compute_coupon(p_coupon, v_sub, v_uid) c;
  end if;
  select * into sm from shipping_methods where id = p_shipping_method and is_active;
  if not found then raise exception 'روش ارسال نامعتبر است'; end if;
  v_ship := case when sm.free_over is not null and (v_sub - v_disc) >= sm.free_over then 0 else sm.cost end;
  select coalesce((value->>'rate')::numeric, 0) into v_taxrate from site_settings where key = 'tax';
  v_tax := round((v_sub - v_disc) * coalesce(v_taxrate,0) / 100);
  v_total := v_sub - v_disc + v_ship + v_tax;
  insert into orders (user_id, subtotal, discount, shipping_cost, tax, total, coupon_id, shipping_method_id, ship_name, ship_mobile, ship_province, ship_city, ship_address, ship_postal, customer_note)
  values (v_uid, v_sub, v_disc, v_ship, v_tax, v_total, v_cid, p_shipping_method, trim(p_name), p_mobile, p_province, p_city, trim(p_address), p_postal, p_note) returning id into v_oid;
  insert into order_items (order_id, product_id, title, size_label, unit_price, quantity, line_total)
  select v_oid, (l->>'pid')::uuid, l->>'title', l->>'size', (l->>'price')::int, (l->>'q')::int, (l->>'price')::int * (l->>'q')::int from jsonb_array_elements(v_lines) l;
  return v_oid;
end $$;

-- Called ONLY by edge functions (service role) after the gateway verified the payment. Idempotent.
create or replace function finalize_payment(p_order uuid, p_authority text, p_ref text, p_pan text) returns text
language plpgsql security definer set search_path = public as $$
declare o orders; it order_items; v_new int;
begin
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'order not found'; end if;
  if o.stock_deducted or o.payment_status = 'paid' then return 'already_paid'; end if;
  for it in select * from order_items where order_id = p_order order by product_id loop
    update inventory set quantity = quantity - it.quantity, updated_at = now() where product_id = it.product_id and quantity >= it.quantity returning quantity into v_new;
    if not found then
      -- paid but out of stock: flag for manual handling/refund instead of failing silently
      update orders set payment_status = 'paid', status = 'processing', internal_note = coalesce(internal_note,'') || E'\n⚠ موجودی هنگام پرداخت ناکافی بود: ' || it.title where id = p_order;
      update payments set status = 'paid', ref_id = p_ref, card_pan = p_pan, verified_at = now() where authority = p_authority;
      return 'paid_stock_conflict';
    end if;
    insert into inventory_transactions (product_id, delta, reason, order_id, balance_after) values (it.product_id, -it.quantity, 'sale', p_order, v_new);
    update products set sold_count = sold_count + it.quantity where id = it.product_id;
  end loop;
  update payments set status = 'paid', ref_id = p_ref, card_pan = p_pan, verified_at = now() where authority = p_authority;
  update orders set payment_status = 'paid', status = 'paid', stock_deducted = true where id = p_order;
  if o.coupon_id is not null then
    insert into coupon_usages (coupon_id, order_id, user_id, discount) values (o.coupon_id, o.id, o.user_id, o.discount) on conflict do nothing;
    update coupons set used_count = used_count + 1 where id = o.coupon_id;
  end if;
  insert into invoices (order_id) values (p_order) on conflict do nothing;
  return 'ok';
end $$;
revoke all on function finalize_payment from public, anon, authenticated;
grant execute on function finalize_payment to service_role;

-- Admin dashboard stats
create or replace function admin_stats() returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'total_sales', coalesce((select sum(total) from orders where payment_status='paid' and status not in ('cancelled','returned')),0),
    'orders', (select count(*) from orders),
    'pending', (select count(*) from orders where status in ('pending_payment','paid','processing','ready_to_ship')),
    'completed', (select count(*) from orders where status='delivered'),
    'customers', (select count(*) from profiles),
    'products', (select count(*) from products),
    'low_stock', (select count(*) from inventory i join products p on p.id=i.product_id where i.quantity <= i.low_stock_threshold and p.is_active),
    'daily', coalesce((select jsonb_agg(x order by x->>'d') from (select jsonb_build_object('d', to_char(d,'YYYY-MM-DD'), 'v', coalesce(sum(o.total),0)) x from generate_series(current_date-29, current_date, '1 day') d left join orders o on o.created_at::date = d::date and o.payment_status='paid' group by d) s),'[]'),
    'monthly', coalesce((select jsonb_agg(x order by x->>'d') from (select jsonb_build_object('d', to_char(d,'YYYY-MM'), 'v', coalesce(sum(o.total),0)) x from generate_series(date_trunc('month',current_date)-interval '11 months', date_trunc('month',current_date), '1 month') d left join orders o on date_trunc('month',o.created_at)=d and o.payment_status='paid' group by d) s),'[]')
  ) into r;
  return r;
end $$;

-- ===== RLS =====
do $$ declare t text; begin
  for t in select unnest(array['profiles','user_roles','brands','categories','products','product_images','tire_specifications','inventory','inventory_transactions','addresses','carts','cart_items','shipping_methods','coupons','orders','order_items','payments','payment_transactions','coupon_usages','invoices','order_status_history','site_settings','banners','blog_posts','faqs','audit_logs'])
  loop execute format('alter table %I enable row level security', t); end loop; end $$;

-- public catalogue
create policy brands_read on brands for select using (is_active or is_staff());
create policy categories_read on categories for select using (is_active or is_staff());
create policy products_read on products for select using (is_active or is_staff());
create policy pimg_read on product_images for select using (true);
create policy spec_read on tire_specifications for select using (true);
create policy inv_read on inventory for select using (true);
create policy ship_read on shipping_methods for select using (is_active or is_staff());
create policy banners_read on banners for select using (is_active or is_staff());
create policy blog_read on blog_posts for select using (is_published or is_staff());
create policy faq_read on faqs for select using (is_active or is_staff());
create policy settings_read on site_settings for select using (key not like 'secret_%' and key not like 'gateway_%' or is_admin());
-- catalogue writes: admin
do $$ declare t text; begin
  for t in select unnest(array['brands','categories','products','product_images','tire_specifications','inventory','shipping_methods','banners','blog_posts','faqs','coupons'])
  loop execute format('create policy %I on %I for all using (is_admin()) with check (is_admin())', t||'_admin_w', t); end loop; end $$;
create policy settings_admin_w on site_settings for all using (is_admin()) with check (is_admin());
-- profiles
create policy profiles_own_read on profiles for select using (id = auth.uid() or is_staff());
create policy profiles_own_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create or replace function guard_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_blocked is distinct from old.is_blocked and not is_admin() then raise exception 'forbidden'; end if;
  return new;
end $$;
create trigger t_guard_profile before update on profiles for each row execute function guard_profile();
create policy profiles_admin_update on profiles for update using (is_admin());
-- roles
create policy roles_self_read on user_roles for select using (user_id = auth.uid() or is_admin());
create policy roles_admin_w on user_roles for all using (has_role(array['super_admin']::app_role[])) with check (has_role(array['super_admin']::app_role[]));
-- addresses & carts
create policy addr_own on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cart_own on carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cartitems_own on cart_items for all using (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid())) with check (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()));
-- orders: customers read own; staff read/update; creation only via place_order()
create or replace function owns_order(o uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from orders where id = o and user_id = auth.uid()) $$;
create policy orders_read on orders for select using (is_staff());
create policy orders_staff_update on orders for update using (has_role(array['admin','order_manager']::app_role[])) with check (has_role(array['admin','order_manager']::app_role[]));
create policy oitems_read on order_items for select using ((owns_order(order_id) or is_staff()));
create policy payments_read on payments for select using ((owns_order(order_id) or is_staff()));
create policy ptx_staff on payment_transactions for select using (is_staff());
create policy cusage_staff on coupon_usages for select using (is_staff());
create policy invoices_read on invoices for select using ((owns_order(order_id) or is_staff()));
create policy osh_read on order_status_history for select using ((owns_order(order_id) or is_staff()));
create policy invtx_staff on inventory_transactions for select using (is_staff());
create policy audit_admin on audit_logs for select using (is_admin());
-- orders.internal_note must not leak to customers: expose via view
create view my_orders as
  select id, order_number, status, payment_status, subtotal, discount, shipping_cost, tax, total, ship_name, ship_mobile, ship_province, ship_city, ship_address, ship_postal, tracking_code, estimated_delivery, created_at from orders where user_id = auth.uid();
grant select on my_orders to authenticated;
-- storage bucket for product images
insert into storage.buckets (id, name, public) values ('product-images','product-images', true) on conflict do nothing;
create policy "img public read" on storage.objects for select using (bucket_id = 'product-images');
create policy "img admin write" on storage.objects for all using (bucket_id = 'product-images' and is_admin()) with check (bucket_id = 'product-images' and is_admin());

revoke execute on function compute_coupon(text,int,uuid) from public, anon, authenticated;
