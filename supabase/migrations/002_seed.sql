-- Reference data (not demo orders). Replace/extend from the admin panel.
insert into brands (name, slug, country, is_iranian, sort_order) values
('Michelin','michelin','فرانسه',false,1),('Bridgestone','bridgestone','ژاپن',false,2),('Continental','continental','آلمان',false,3),
('Pirelli','pirelli','ایتالیا',false,4),('Goodyear','goodyear','آمریکا',false,5),('Hankook','hankook','کره جنوبی',false,6),
('Kumho','kumho','کره جنوبی',false,7),('Yokohama','yokohama','ژاپن',false,8),('بارز','barez','ایران',true,9),('یزد تایر','yazd-tire','ایران',true,10),('ایران یاسا','iran-yasa','ایران',true,11)
on conflict do nothing;
insert into categories (kind,name,slug,sort_order) values
('passenger','لاستیک سواری','passenger',1),('truck','لاستیک سنگین','truck',2) on conflict do nothing;
insert into shipping_methods (name,cost,free_over,eta_text,sort_order) values
('پست پیشتاز',150000,15000000,'۳ تا ۵ روز کاری',1),('تیپاکس',220000,20000000,'۲ تا ۴ روز کاری',2),('حمل با باربری (سنگین)',600000,40000000,'۳ تا ۷ روز کاری',3);
insert into site_settings (key,value) values
('store','{"name":"بازرگانی لاستیک مهین‌پور","phone":"021-91000000","email":"info@example.com","address":"تهران، خیابان نمونه، پلاک ۱"}'),
('tax','{"rate":0}'),
('gateway_config','{"active":"online","sandbox":true,"online":{"enabled":true},"snappay":{"enabled":true}}')
on conflict do nothing;
-- gateway MERCHANT IDs/API keys are NOT stored here: set them with `supabase secrets set ZARINPAL_MERCHANT_ID=... SNAPPPAY_CLIENT_ID=... SNAPPPAY_CLIENT_SECRET=... SNAPPPAY_USERNAME=... SNAPPPAY_PASSWORD=...`

with b as (select slug,id from brands), c as (select slug,id from categories),
p as (
 insert into products (slug,title,brand_id,category_id,kind,model,description,price,sale_price,rating,sold_count)
 select v.slug, v.title, (select id from b where b.slug=v.brand), (select id from c where c.slug=v.kind::text), v.kind::tire_kind, v.model, v.descr, v.price, v.sale, v.rating, v.sold
 from (values
 ('michelin-primacy4-205-55r16','لاستیک میشلن 205/55R16 Primacy 4','michelin','passenger','Primacy 4','تعادل عالی میان کیلومتر عمر، ترمز روی جاده خیس و سکوت کابین.',9800000,8900000,4.8,320),
 ('bridgestone-turanza-215-60r16','لاستیک بریجستون 215/60R16 Turanza T005','bridgestone','passenger','Turanza T005','راحتی و پایداری در سرعت‌های بالا.',10400000,null,4.7,210),
 ('continental-comfort-195-65r15','لاستیک کنتیننتال 195/65R15 ComfortContact','continental','passenger','ComfortContact CC6','طراحی‌شده برای سواری نرم و عمر طولانی.',7600000,6900000,4.6,415),
 ('pirelli-p7-225-45r17','لاستیک پیرلی 225/45R17 Cinturato P7','pirelli','passenger','Cinturato P7','فرمان‌پذیری اسپرت با مصرف سوخت کمتر.',12500000,null,4.7,98),
 ('hankook-ventus-205-55r16','لاستیک هانکوک 205/55R16 Ventus Prime3','hankook','passenger','Ventus Prime3','کیفیت بالا با قیمت منطقی.',6900000,6200000,4.5,540),
 ('kumho-solus-185-65r15','لاستیک کومهو 185/65R15 Solus','kumho','passenger','Solus KH17','انتخاب اقتصادی برای خودروهای شهری.',4800000,null,4.3,610),
 ('barez-205-60r14','لاستیک بارز 205/60R14 P624','barez','passenger','P624','تولید ایران؛ مناسب پژو، سمند و پراید.',3100000,2850000,4.2,980),
 ('yazd-185-65r14','لاستیک یزد تایر 185/65R14','yazd-tire','passenger','Y-100','اقتصادی و در دسترس.',2650000,null,4.1,720),
 ('michelin-xze2-315-80r225','لاستیک میشلن 315/80R22.5 X Multi Z','michelin','truck','X Multi Z','لاستیک محور جلو و عقب مسافت بلند، عمر آج بالا.',42500000,39800000,4.9,75),
 ('bridgestone-r249-295-80r225','لاستیک بریجستون 295/80R22.5 R249','bridgestone','truck','R249 Ecopia','صرفه‌جویی سوخت در مسیرهای بین‌شهری.',38700000,null,4.7,64),
 ('continental-hdr2-385-65r225','لاستیک کنتیننتال 385/65R22.5 HTR2','continental','truck','HTR2','ویژه محور تریلر با ظرفیت بار بالا.',41200000,null,4.6,41),
 ('goodyear-kmax-315-70r225','لاستیک گودیر 315/70R22.5 KMAX S','goodyear','truck','KMAX S','پایداری و ترمز عالی برای کشنده.',40100000,37900000,4.7,52),
 ('hankook-ah35-295-80r225','لاستیک هانکوک 295/80R22.5 AH35','hankook','truck','AH35','محور جلو؛ مناسب اتوبوس و کامیون.',33800000,31500000,4.5,88),
 ('yokohama-104z-11r225','لاستیک یوکوهاما 11R22.5 104ZR','yokohama','truck','104ZR','مقاوم در برابر سایش نامتقارن.',31900000,null,4.4,37),
 ('barez-1200r20','لاستیک بارز 12.00R20 کامیون','barez','truck','BZ-700','تولید ایران؛ مناسب کامیون‌های ده‌چرخ.',24500000,22900000,4.3,260),
 ('iran-yasa-1100r20','لاستیک ایران یاسا 11.00R20','iran-yasa','truck','IY-300','اقتصادی برای حمل‌ونقل داخلی.',21800000,null,4.2,190)
 ) as v(slug,title,brand,kind,model,descr,price,sale,rating,sold)
 returning id, slug)
insert into tire_specifications (product_id,width,aspect_ratio,rim_diameter,size_label,load_index,speed_rating,country,dot_date,season,vehicle_type,position,usage_type)
select p.id, s.w, s.a, s.r, s.size, s.li, s.sr, s.country, s.dot, s.season, s.vt, s.pos, s.usage from p join (values
 ('michelin-primacy4-205-55r16',205,55,16,'205/55R16','91','V','فرانسه','4224','تابستانی','سدان',null,null),
 ('bridgestone-turanza-215-60r16',215,60,16,'215/60R16','95','H','ژاپن','3924','تابستانی','سدان / SUV',null,null),
 ('continental-comfort-195-65r15',195,65,15,'195/65R15','91','H','آلمان','4124','تابستانی','سدان',null,null),
 ('pirelli-p7-225-45r17',225,45,17,'225/45R17','94','W','ایتالیا','4324','تابستانی','اسپرت',null,null),
 ('hankook-ventus-205-55r16',205,55,16,'205/55R16','91','V','کره جنوبی','4224','تابستانی','سدان',null,null),
 ('kumho-solus-185-65r15',185,65,15,'185/65R15','88','T','کره جنوبی','3924','چهارفصل','هاچ‌بک',null,null),
 ('barez-205-60r14',205,60,14,'205/60R14','88','H','ایران','4324','چهارفصل','سدان',null,null),
 ('yazd-185-65r14',185,65,14,'185/65R14','86','T','ایران','4224','چهارفصل','هاچ‌بک',null,null),
 ('michelin-xze2-315-80r225',315,80,22.5,'315/80R22.5','156/150','L','فرانسه','4124','','کشنده','محور جلو','بین‌شهری'),
 ('bridgestone-r249-295-80r225',295,80,22.5,'295/80R22.5','152/148','M','ژاپن','3924','','کامیون','محور جلو','بین‌شهری'),
 ('continental-hdr2-385-65r225',385,65,22.5,'385/65R22.5','160','K','آلمان','4324','','تریلی','محور تریلر','بین‌شهری'),
 ('goodyear-kmax-315-70r225',315,70,22.5,'315/70R22.5','154/150','L','آمریکا','4224','','کشنده','محور عقب','بین‌شهری'),
 ('hankook-ah35-295-80r225',295,80,22.5,'295/80R22.5','152/148','M','کره جنوبی','4124','','اتوبوس','محور جلو','شهری'),
 ('yokohama-104z-11r225',null,null,22.5,'11R22.5','146/143','L','ژاپن','3924','','کامیون','محور عقب','بین‌شهری'),
 ('barez-1200r20',null,null,20,'12.00R20','152/149','J','ایران','4324','','کامیون','محور عقب','عمومی / معدنی'),
 ('iran-yasa-1100r20',null,null,20,'11.00R20','146/143','J','ایران','4224','','کامیون','محور عقب','عمومی')
) as s(slug,w,a,r,size,li,sr,country,dot,season,vt,pos,usage) on s.slug = p.slug;

insert into inventory (product_id, quantity) select id, 5 + (abs(hashtext(slug)) % 60) from products on conflict do nothing;
update inventory set quantity = 3 where product_id = (select id from products where slug='pirelli-p7-225-45r17');
insert into product_images (product_id, url, sort_order)
select id, case when kind='passenger' then '/img/tire-tread.jpg' else '/img/tire-truck.jpg' end, 0 from products;
insert into product_images (product_id, url, sort_order)
select id, '/img/tire-truck2.jpg', 1 from products where kind='truck';
insert into faqs (question,answer,sort_order) values
('چگونه سایز لاستیک خودرو را پیدا کنم؟','سایز روی دیواره لاستیک فعلی (مثل 205/55R16) و برچسب درب راننده درج شده است.',1),
('تاریخ تولید لاستیک را چطور بررسی کنم؟','چهار رقم DOT روی دیواره: دو رقم اول هفته و دو رقم دوم سال تولید است؛ مثلاً 4224 یعنی هفته ۴۲ سال ۲۰۲۴.',2),
('ارسال سفارش چقدر طول می‌کشد؟','بسته به روش ارسال و مقصد، بین ۲ تا ۷ روز کاری.',3),
('آیا امکان مرجوعی وجود دارد؟','شرایط ارسال و بازگشت کالا در صفحه مربوطه توضیح داده شده است.',4);
insert into blog_posts (slug,title,excerpt,content) values
('tire-size-guide','راهنمای انتخاب سایز لاستیک','عدد 205/55R16 یعنی چه؟','در سایز 205/55R16، عدد ۲۰۵ عرض آج به میلی‌متر، ۵۵ نسبت ارتفاع دیواره به عرض (٪) و ۱۶ قطر رینگ به اینچ است. همیشه از سایز پیشنهادی سازنده خودرو استفاده کنید.'),
('light-vs-heavy','تفاوت لاستیک خودروهای سبک و سنگین','ساختار، فشار باد و ظرفیت بار','لاستیک سنگین با ساختار تمام‌فولادی، فشار باد بالاتر (۸ تا ۹ بار) و شاخص بار دوگانه ساخته می‌شود. لاستیک سواری برای راحتی و فرمان‌پذیری بهینه شده است.'),
('when-to-replace','زمان مناسب تعویض لاستیک','عمق آج و عمر مفید','وقتی عمق آج به ۱.۶ میلی‌متر برسد یا لاستیک بیش از ۶ سال عمر داشته باشد، باید تعویض شود. ترک‌خوردگی و برآمدگی دیواره نیز نشانه تعویض فوری است.'),
('dot-date','بررسی تاریخ تولید لاستیک','کد DOT را بخوانید','چهار رقم آخر کد DOT هفته و سال تولید را نشان می‌دهد. لاستیک بیش از ۳ سال انبارشده را نخرید.'),
('choose-brand','راهنمای انتخاب برند لاستیک','برند، بودجه و نوع استفاده','برندهای پریمیوم عمر و ایمنی بیشتر، برندهای متوسط بهترین نسبت قیمت به کیفیت و برندهای ایرانی گزینه اقتصادی‌اند.');
