# تقرير الفحص العميق للموقع — ثغرات، أخطاء، وتضاربات معمارية (`Legends`)

- **تاريخ الفحص:** 2026-12-04
- **نطاق الفحص:** الخادم (`F:\Downloads\Legends\backend`)، الواجهة وخدمة الـ PWA (`F:\Downloads\Legends\website`)، ملفات الحاويات والنشر (`Dockerfile`, `backend/deploy/`)، وفحص الحزم (`composer audit`, `npm audit`).
- **نوع الفحص:** قراءة وتحليل شامل للكود والإعدادات بدون تعديل ملفات.

---

## ملخص تنفيذي سريع

| التصنيف | العدد / الحالة | أبرز ما تم اكتشافه |
| :--- | :--- | :--- |
| **الحزمة (1): حرج وعالٍ — الأمن والبنية التحتية** | 1 حرج + 4 عالٍ | تعطل إبطال الجلسات في Redis (`Sessions::forget`)، تشغيل حاويات الإنتاج كـ `APP_ENV=demo` و`SIMULATOR_ENABLED=true`، ثغرة SSRF في Web Push، ثغرة وصول غير مصادق لمباريات `Intro`، ثغرات Open Redirect في `?next=` و`sw.js` + روابط بدون فحص بروتوكول |
| **الحزمة (2): عالٍ — منطق اللعب والتزامن المالي** | 6 مجموعات عالية | تصادمات `idempotency_key` عالمية، سباقات `TOCTOU` في الوديات والإعلانات والفتحات، سقوط أوامر الـ Timeout في المباريات الحية، حذف المزادات عند تعذّر الإغلاق، تحرير لاعب مقفل في مباراة، فجوات تجديد الموسم وحذف الحساب |
| **الحزمة (3): عالٍ ومتوسط — الواجهة والـ PWA وGoogle AdSense** | 1 عالٍ + 4 متوسط | حقن `adsbygoogle.js` من `router.php` في صفحات `404` والدخول والمباريات، `<AdSlot />` بدون شروط تحميل، سباقات إعلانات المكافأة، تسريب WebSocket/Polling/Unity/Mic، أخطاء `sw.js` و`404` القراءة وتسريب الحالة بعد الخروج |
| **الحزمة (4): متوسط ومنخفض — إعدادات وتوافق DB ومتفرقات** | 2 متوسط + 9 منخفضة | CSP الإلزامية غير مفعلة (`Report-Only`)، تجاوز حظر الحساب via Telegram/WhatsApp، فتح `/apps/` في Reverb، تضارب `game.crests` و`.env.example`، ملاحظات `PostgresConnection` / `ImmediatePdo`، وأخطاء متفرقة |
| **فحص الاعتماديات (`composer` / `npm`)** | 38 تنبيهاً بالخادم / 0 تشغيلي بالواجهة | `composer audit`: 38 تنبيهاً في 6 حزم (`laravel/framework`, `web-token/jwt-library`, `symfony/*`, `phpseclib`). `npm audit --omit=dev`: **0 ثغرات**. (18 في `devDependencies` فقط) |
| **تم التحقق من سلامته (`Verified Clean`)** | سليم | استعلامات SQL المعلمة (لا يوجد SQL Injection)، خلو الكود من `eval`/`exec`/`unserialize`، تواقيع Webhook (`hash_equals`)، تحقق Google RS256، إعادة ترميز الصور بـ GD، ونجاح `php artisan route:cache` |

---

## الحزمة (1): الثغرات الحرجة والعالية في الأمن والبنية التحتية (الأولوية القصوى)

### 1.1 [حرج Critical] تعطّل إبطال جلسات المتصفح `Sessions::forget()` في الإنتاج (تضارب Redis vs SQL)
- **المواضع:**
  - [backend/app/Auth/Sessions.php#L11-L14](file:///f:/Downloads/Legends/backend/app/Auth/Sessions.php#L11-L14)
  - [backend/deploy/docker/start.sh#L63-L65](file:///f:/Downloads/Legends/backend/deploy/docker/start.sh#L63-L65) و[backend/deploy/vps/compose.yml#L38](file:///f:/Downloads/Legends/backend/deploy/vps/compose.yml#L38)
  - [backend/app/Auth/GoogleLinker.php#L61-L70](file:///f:/Downloads/Legends/backend/app/Auth/GoogleLinker.php#L61-L70) و[backend/app/Http/Controllers/AccountLinkController.php#L67-L70](file:///f:/Downloads/Legends/backend/app/Http/Controllers/AccountLinkController.php#L67-L70) و[backend/app/Auth/OfficialAccounts.php#L33-L49](file:///f:/Downloads/Legends/backend/app/Auth/OfficialAccounts.php#L33-L49)
  - [backend/app/Http/Controllers/Api/AdminController.php#L152-L154](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/AdminController.php#L152-L154) و[backend/app/Http/Controllers/Api/AuthController.php#L302-L303](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/AuthController.php#L302-L303)
  - [backend/bootstrap/app.php#L27](file:///f:/Downloads/Legends/backend/bootstrap/app.php#L27)
- **السبب والميكانيكية:**
  - في بيئة الإنتاج عبر Docker يفعّل `compose.yml` (`REDIS_HOST: redis`) السطر `export CACHE_STORE=redis SESSION_DRIVER=redis QUEUE_CONNECTION=redis` داخل `start.sh`.
  - الدالة `Sessions::forget(int $userId)` تنفذ فقط حذفاً من جدول SQL `sessions` ولا تتعامل مع Redis إطلاقاً.
  - عند محاولة `GoogleLinker::resolve()` طرد من سجّل مسبقاً ببريد غير موثّق (قبل دخول صاحب البريد الحقيقي عبر Google)، يقوم الكود بتصفير كلمة المرور وحذف التوكنات واستدعاء `Sessions::forget()`. وبسبب تصفير كلمة المرور (`$user->password = null`) تتخطى middleware `AuthenticateSession` التحقق من تغيّر الهاش، وتبقى جلسة المتصفح السابقة صالحة في Redis. نفس الخلل يحدث عند `AdminController::suspend()` و`AuthController::reset()` و`AccountDeletion::delete()`.
  - إضافةً إلى ذلك، مسار `/broadcasting/auth` في `bootstrap/app.php` يستخدم `['web', 'throttle:240,1,broadcast-auth-web']` ولا يطبّق `NotSuspended`.
- **الأثر الفني:**
  - بقاء جلسات المتصفح نشطة في Redis بعد تعليق الحساب أو تصفير كلمة المرور أو استرجاع الحساب عبر Google.
  - إذا سبق شخص وسجّل ببريد مطوّر معرف في `OfficialAccounts` ثم دخل المطوّر بحساب Google، فإن الجلسة الباقية للمهاجم تترقّى تلقائياً إلى صلاحية `admin`.
  - تبقى الجلسة المعلّقة قادرة على أخذ صلاحية الاشتراك في القنوات الخاصة عبر `/broadcasting/auth`.
- **الإصلاح المقترح:**
  - إضافة عمود `auth_version` (أو `session_epoch`) في جدول `users` يُحفظ في الجلسة عند الدخول ويُفحص عبر middleware في `web` و`api` و`/broadcasting/auth`، ويزداد عند تعليق الحساب أو ربط Google أو تغيير/تصفير كلمة المرور (أو فهرسة مفاتيح جلسات Redis لكل مستخدم وحذفها عند الطرد)، مع إضافة `NotSuspended` لمجموعة `withBroadcasting`.

---

### 1.2 [عالي High] تشغيل حاويات الإنتاج بإعدادات `APP_ENV=demo` و`SIMULATOR_ENABLED=true` داخل `Dockerfile`
- **المواضع:**
  - [Dockerfile#L55-L58](file:///f:/Downloads/Legends/Dockerfile#L55-L58)
  - [backend/deploy/vps/compose.yml#L35-L51](file:///f:/Downloads/Legends/backend/deploy/vps/compose.yml#L35-L51) و[backend/deploy/docker/start.sh#L67-L82](file:///f:/Downloads/Legends/backend/deploy/docker/start.sh#L67-L82)
  - [backend/app/Http/Controllers/Api/LeagueController.php#L191-L198](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/LeagueController.php#L191-L198) و[backend/app/Http/Controllers/Api/LeagueController.php#L448-L532](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/LeagueController.php#L448-L532)
  - [backend/app/Http/Controllers/Api/TournamentController.php#L76-L113](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/TournamentController.php#L76-L113) و[backend/app/Tournament/TournamentFactory.php#L132-L135](file:///f:/Downloads/Legends/backend/app/Tournament/TournamentFactory.php#L132-L135)
  - [backend/app/Http/Middleware/SimulatorEnabled.php#L17](file:///f:/Downloads/Legends/backend/app/Http/Middleware/SimulatorEnabled.php#L17) و[backend/config/game.php#L486](file:///f:/Downloads/Legends/backend/config/game.php#L486)
- **السبب والميكانيكية:**
  - يثبت `Dockerfile` داخل الصورة `.env` وفيه `APP_ENV=demo` و`SIMULATOR_ENABLED=true`، كما ينفذ `php artisan key:generate --force` وقت البناء.
  - لا يضع `compose.yml` أو `start.sh` قيماً صريحة لـ `APP_ENV=production` أو `SIMULATOR_ENABLED=false` (بل يعتمدان على ملف `/opt/legends/.env` الخارجي إن وُجدت فيه).
  - كل المزايا المقيدة بـ `! app()->isProduction()` — مثل تمرير `is_dev: true` لتصفير تكلفة الدوريات والبطولات المخصصة وتجاوز قيود الفرق والمواعيد، ومسار بدء الدوري الفوري `POST /api/v1/leagues/{league}/start`، وفتح مسارات المحاكي `/api/v1/sim/*` — تظل مفتوحة للاعبين متى كانت البيئة غير `production`.
- **الأثر الفني:** إمكانية إنشاء دوريات وبطولات مخصصة مجاناً (`custom_coins = 0`) وبدء الدوريات فوراً واستهلاك المحاكي الكامل في الإنتاج. كما يظل `APP_KEY` المولّد وقت بناء الصورة ثابتاً في أي تشغيل بدون `APP_KEY_SEED`.
- **الإصلاح المقترح:** تصدير `APP_ENV=production` و`SIMULATOR_ENABLED=false` و`LOG_LEVEL=info` صراحةً في `compose.yml` (`*game-env`) أو `start.sh`، وقصر `is_dev` و`LeagueController::start()` على حسابات المشرفين (`$user->isAdmin()`)، وتوليد `APP_KEY` وقت التشغيل لا وقت بناء الصورة.

---

### 1.3 [عالي High] ثغرة SSRF في تسجيل اشتراك Web Push + نقل ملكية الاشتراك بين الحسابات
- **المواضع:**
  - [backend/app/Http/Controllers/Api/NotificationController.php#L58-L82](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/NotificationController.php#L58-L82)
  - [backend/app/Jobs/SendPush.php#L37-L48](file:///f:/Downloads/Legends/backend/app/Jobs/SendPush.php#L37-L48)
  - [backend/database/migrations/2026_10_23_000011_create_push_tables.php#L19](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_23_000011_create_push_tables.php#L19)
- **السبب والميكانيكية:**
  - يقبل `NotificationController::subscribe()` أي رابط يحقق `'endpoint' => 'required|url|max:600'` بدون اشتراط `https://` أو رفض النطاقات الخاصة/المحلية (`127.0.0.1`, `169.254.169.254`, `172.28.*`, `reverb`, `redis`, إلخ). عند إرسال أي إشعار تقوم مهمة `SendPush` داخل حاوية `queue` (المتصلة بشبكة `glm` الداخلية) بإرسال HTTP POST إلى ذلك العنوان.
  - كما أن قاعدة البيانات تجعل `endpoint` فريداً على مستوى الجدول، وعملية `upsert` في `subscribe()` (سواء لـ `webpush` أو `fcm`) تحدث `user_id` بدون التحقق أن المالك الحالي هو نفسه طالب الطلب.
- **الأثر الفني:** توجيه طلبات HTTP من الخادم نحو الشبكة الداخلية لـ Docker أو `localhost` (SSRF)، أو سحب ملكية اشتراك إشعارات/FCM token معروف إلى حساب المهاجم.
- **الإصلاح المقترح:** فرض `https://` ومنفذ `443`، وحل النطاق ورفض كل عناوين loopback/private/link-local/reserved IPv4/IPv6 أو تقييد `endpoint` بنطاقات موفري Web Push المعتمدين (`fcm.googleapis.com`, `*.push.services.mozilla.com`, `web.push.apple.com`, `*.notify.windows.com`) وتعطيل إعادة التوجيه؛ ومنع تغيير `user_id` عند تعارض `endpoint` (برفض `409` أو جعل المفتاح الفريد مركباً `(user_id, endpoint)`).

---

### 1.4 [عالي High] وصول غير مصادق وتعديل على مباريات البداية (Intro) في الإنتاج
- **المواضع:**
  - [backend/app/Http/Middleware/SimulatorEnabled.php#L15-L35](file:///f:/Downloads/Legends/backend/app/Http/Middleware/SimulatorEnabled.php#L15-L35)
  - [backend/app/Experience/Intro.php#L19-L33](file:///f:/Downloads/Legends/backend/app/Experience/Intro.php#L19-L33)
  - [backend/routes/api.php#L560-L574](file:///f:/Downloads/Legends/backend/routes/api.php#L560-L574)
- **السبب والميكانيكية:**
  - مسارات `sim/matches/{match}*` في `routes/api.php` لا تشترط `auth:sanctum`.
  - في الإنتاج (`SIMULATOR_ENABLED=false`) يسمح `SimulatorEnabled::intro()` بمرور أي طلب على تلك المسارات إذا كانت المباراة تحتوي `setup['intro'] = true`، بدون التحقق من تسجيل الدخول وبدون أن يحفظ `Intro::start()` هوية اللاعب (`intro_user_id`) أصلاً.
- **الأثر الفني:** يستطيع أي زائر غير مسجل تخمين أرقام المباريات التعريفية الجارية لقراءتها أو إرسال أوامر تكتيكية عليها أو تحريك الدقائق (`/ticks`) لاستهلاك موارد الخادم أو إفساد مباراة لاعب جديد.
- **الإصلاح المقترح:** حفظ `intro_user_id` في `Intro::start()`، وفرض المصادقة ومطابقة `$request->user('sanctum')?->id` مع `intro_user_id` داخل `SimulatorEnabled::intro()` ومتحكم المحاكي.

---

### 1.5 [عالي High] تحويل مفتوح (Open Redirect) عبر `?next=` و`notificationclick` وروابط `:href` غير مفحوصة البروتوكول
- **المواضع:**
  - [website/src/pages/auth/Login.vue#L41](file:///f:/Downloads/Legends/website/src/pages/auth/Login.vue#L41) و[website/src/pages/auth/Login.vue#L85](file:///f:/Downloads/Legends/website/src/pages/auth/Login.vue#L85) و[website/src/components/GoogleButton.vue#L7](file:///f:/Downloads/Legends/website/src/components/GoogleButton.vue#L7) و[website/src/pages/auth/Register.vue#L30](file:///f:/Downloads/Legends/website/src/pages/auth/Register.vue#L30)
  - [website/src/main.ts#L32-L47](file:///f:/Downloads/Legends/website/src/main.ts#L32-L47) (`freshBuild` و`router.onError`)
  - [website/public/sw.js#L93-L102](file:///f:/Downloads/Legends/website/public/sw.js#L93-L102)
  - [website/src/components/ads/AdReward.vue#L138-L145](file:///f:/Downloads/Legends/website/src/components/ads/AdReward.vue#L138-L145) و[website/src/components/AnnouncementCard.vue#L28-L43](file:///f:/Downloads/Legends/website/src/components/AnnouncementCard.vue#L28-L43) و[website/src/lib/bots.ts#L8-L25](file:///f:/Downloads/Legends/website/src/lib/bots.ts#L8-L25)
  - [website/src/pages/DownloadPage.vue#L80-L114](file:///f:/Downloads/Legends/website/src/pages/DownloadPage.vue#L80-L114) و[website/src/pages/reading/SitePage.vue#L34-L40](file:///f:/Downloads/Legends/website/src/pages/reading/SitePage.vue#L34-L40) و[website/src/components/store/StoreCard.vue#L38-L44](file:///f:/Downloads/Legends/website/src/components/store/StoreCard.vue#L38-L44) و[website/src/components/SupportLinks.vue#L21-L48](file:///f:/Downloads/Legends/website/src/components/SupportLinks.vue#L21-L48)
  - [website/src/pages/AdminPage.vue#L1808-L1813](file:///f:/Downloads/Legends/website/src/pages/AdminPage.vue#L1808-L1813)
- **السبب والميكانيكية:**
  - `Login.vue:41` يقبل `route.query.next.startsWith('/')` بدون رفض `//` أو `/\`. تمرير `?next=//evil.com` يجعل مسار Vue Router `to.fullPath` يبدأ بـ `//`، وعند أي خطأ في تحميل ملفات JS (مثل أثناء نشر نسخة جديدة) يستدعي `router.onError` الدالة `freshBuild(to.fullPath)` فينفذ `location.assign('//evil.com')` محوّلاً المتصفح خارج النطاق! (كذلك روابط التسجيل و`GoogleButton` تضيّع `?next=`).
  - في `sw.js:95`، لا يتحقق معالج النقر على الإشعار `notificationclick` من تطابق `url.origin === location.origin`، فيقبل فتح روابط خارجية إذا جاءت في `data.link`.
  - روابط `:href="watch.ad.cta_url"` و`AnnouncementCard` و`bots.ts` (`tab.location.href = url`) والمتجر والدعم لا تفحص البروتوكول (`http:`/`https:`), و`AnnouncementCard.vue:28` يعامل `//host` كمسار داخلي لـ `RouterLink`, و`SupportLinks.vue` يفتقر لـ `noreferrer`, و`AdminPage.vue:1809` لا يمرّر `b.name` عبر `encodeURIComponent()`.
- **الإصلاح المقترح:** بناء دوال موحدة `safeUrl()` و`safeInternalPath()` لرفض `//` وأي بروتوكول غير `http:`/`https:` (مع `mailto:`/`tel:` لصفحة التواصل فقط)، وفحص `u.origin === location.origin` في `sw.js`، وإضافة `noreferrer` مع `noopener`، وتمرير `encodeURIComponent(b.name)` في `AdminPage.vue`.

---

## الحزمة (2): ثغرات منطق اللعب والتزامن المالي (High)

### 2.1 [عالي High] تصادمات `idempotency_key` عبر المستخدمين وسقوط التكرار في المفاوضات والمباريات
- **المواضع:**
  - [backend/app/Http/Controllers/Api/DealsController.php#L27-L70](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/DealsController.php#L27-L70)
  - [backend/app/Store/Chests.php#L34-L61](file:///f:/Downloads/Legends/backend/app/Store/Chests.php#L34-L61) و[backend/app/Wallet/Wallet.php#L33-L43](file:///f:/Downloads/Legends/backend/app/Wallet/Wallet.php#L33-L43) و[backend/database/migrations/2026_11_10_000004_auctions_negotiations_chests.php#L23-L46](file:///f:/Downloads/Legends/backend/database/migrations/2026_11_10_000004_auctions_negotiations_chests.php#L23-L46)
  - [backend/app/Market/Auctions.php#L59-L65](file:///f:/Downloads/Legends/backend/app/Market/Auctions.php#L59-L65)
  - [backend/app/Market/ReleaseClause.php#L35-L49](file:///f:/Downloads/Legends/backend/app/Market/ReleaseClause.php#L35-L49) و[backend/app/Market/Transfers.php#L94-L97](file:///f:/Downloads/Legends/backend/app/Market/Transfers.php#L94-L97)
  - [backend/app/Market/BotNegotiation.php#L33-L64](file:///f:/Downloads/Legends/backend/app/Market/BotNegotiation.php#L33-L64)
  - [backend/app/Http/Controllers/Api/MatchController.php#L318-L322](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/MatchController.php#L318-L322) و[backend/database/migrations/2026_10_22_000007_create_match_actions_table.php#L31](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_22_000007_create_match_actions_table.php#L31)
- **السبب والأثر:**
  - `Chests::open` و`Auctions::bid` و`Wallet::post` و`Transfers::offer` تتعامل مع `idempotency_key` على مستوى عالمي في الجدول دون ربطه بـ `user_id`/`club_id`/النادي أو التحقق من تطابق المبلغ والمشتري:
    - في `Chests::open`: الفحص يسبق المعاملة ولا يفلتر بـ `user_id`، ما يعيد نتيجة صندوق فتحه مستخدم آخر بنفس المفتاح.
    - في `Auctions::bid`: الفحص لا يتأكد من `club_id` و`player_id` ويرجع حالة المزاد كأنه نجح.
    - في `ReleaseClause::pay`: عند تطابق مفتاح `clause:{$key}` يعود الكود من المعاملة ويرسل `Inbox::send` للشرط الجزائي حتى لو لم تتم عملية دفع جديدة.
    - في `BotNegotiation::offer`: تجاهل `$key` في الردود المضادة يجعل إعادة إرسال نفس الطلب عند بطء الشبكة يستهلك جولات التفاوض ويقلص `ask` أو يغلق التفاوض.
    - في `MatchController::order` + `match_actions`: الفهرس الفريد على `['match_id', 'idempotency_key']` يغفل `side`، فلو أرسل الفريقان مفتاحاً متشابهاً في نفس المباراة يُحذف أمر الثاني بـ `insertOrIgnore` ويرد عليه `target_tick` خصمه.
- **الإصلاح:** إضافة بادئة الملكية على الخادم (`"{$userId}:{$clubId}:{$key}"`) أو تحويل القيود الفريدة لتشمل المالك/الجهة (`['match_id', 'side', 'idempotency_key']`) مع التحقق من تطابق المعطيات داخل `DB::transaction()`، وحفظ `last_key` في `bot_negotiations`.

---

### 2.2 [عالي High] سباقات تزامن (`TOCTOU`) خارج `DB::transaction()`
- **المواضع:**
  - [backend/app/League/Friendlies.php#L73-L147](file:///f:/Downloads/Legends/backend/app/League/Friendlies.php#L73-L147) و[backend/database/migrations/2026_10_29_000004_friendlies.php#L24](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_29_000004_friendlies.php#L24)
  - [backend/app/Ads/AdReward.php#L21-L53](file:///f:/Downloads/Legends/backend/app/Ads/AdReward.php#L21-L53) و[backend/app/Ads/HouseAds.php#L69-L78](file:///f:/Downloads/Legends/backend/app/Ads/HouseAds.php#L69-L78)
  - [backend/app/League/CoachSlots.php#L44-L62](file:///f:/Downloads/Legends/backend/app/League/CoachSlots.php#L44-L62)
  - [backend/app/Market/Transfers.php#L35-L70](file:///f:/Downloads/Legends/backend/app/Market/Transfers.php#L35-L70) و[backend/app/Market/Loans.php#L21-L47](file:///f:/Downloads/Legends/backend/app/Market/Loans.php#L21-L47)
  - [backend/app/League/Alliance.php#L34-L65](file:///f:/Downloads/Legends/backend/app/League/Alliance.php#L34-L65) و[backend/app/League/Alliance.php#L268-L291](file:///f:/Downloads/Legends/backend/app/League/Alliance.php#L268-L291)
  - [backend/app/Simulator/Simulator.php#L181-L219](file:///f:/Downloads/Legends/backend/app/Simulator/Simulator.php#L181-L219)
- **السبب والأثر:**
  - لأن قفل الكتابة الوحيد (`WRITE_LOCK` في PostgreSQL و`ImmediatePdo` في SQLite) لا يبدأ إلا عند فتح `DB::transaction()`, فإن الفحوصات قبلها تتسابق عند إرسال طلبين بالتوازي:
    - **`Friendlies::play`:** تفحص الحد اليومي للخصم وسعر المجانية والرصيد وتحاكي 90 دقيقة قبل `DB::transaction()` (ولا يوجد `unique(['club_id', 'opponent_id', 'day'])`), فيمكن لعب وديتين مجانيتين في نفس اليوم ضد نفس النادي وكسب لياقة وتدريب مضاعف.
    - **`AdReward::apply` + `HouseAds::verify`:** يحرق `used_at` قبل المعاملة حتى لو رفضت `AdReward` لاحقاً عند الحد الأقصى؛ كما أن `AdReward` يقرأ وقت الانتهاء بعد ذلك بدون التحقق من بقاء سجل التدريب أو أن `stadium_builds.status === 'building'`، فلو أنهى الكرون المهمة لحظياً يحلل `Carbon::parse(null)` كالوقت الحالي!
    - **`CoachSlots::unlock`:** يحسب السعر خارج المعاملة قبل قفل المستخدم، وقد يخصم سعراً قديماً إذا انفتحت فتحة مجدولة للتو.
    - **`Transfers::list` و`Loans::ask` و`Alliance::create/decide` و`Simulator::advance`:** تُجري فحوصات السقف والتكرار والتعديل بدون معاملة موحدة (خاصة `SimulatorController::ticks` الذي يمرر كائناً قديماً لـ `Simulator::advance` فيتصادم مع `/actions`).
- **الإصلاح:** نقل كل عمليات التحقق والتسعير والقراءة التعديلية إلى داخل `DB::transaction()` مع قفل/تحديث مشروط وإعادة قراءة السجلات داخل المعاملة، وإضافة `unique(['club_id', 'opponent_id', 'day'])` أو التحقق القافل على `friendlies`.

---

### 2.3 [عالي High] سقوط أوامر الـ Timeout في المباريات الحية بعد قبولها من الـ API
- **المواضع:**
  - [backend/app/Http/Controllers/Api/MatchController.php#L316](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/MatchController.php#L316)
  - [backend/app/League/MatchOrders.php#L54-L66](file:///f:/Downloads/Legends/backend/app/League/MatchOrders.php#L54-L66)
- **السبب والأثر:** يقبل متحكم `MatchController::order()` التبديلات والأوامر التكتيكية متى كان `CoachWindows::open($state) || Timeouts::active($m->id)` صحيحاً. لكن عندما تحاكي `MatchRunner` الدقيقة التالية وتستدعي `MatchOrders::forMinute()`، تفحص الدالة `if (! CoachWindows::open($state))` فقط متجاهلةً `Timeouts::active()`! فتُصفى كل الأوامر عدا تبديل الإصابة الطارئ، وتبقى أوامر الـ Timeout معلقة إلى نافذة توقف تالية أو لا تُنفذ مطلقاً بعد الدقيقة 75.
- **الإصلاح:** مراعاة التوقف النشط بالـ `match_timeouts` داخل `MatchOrders::forMinute()` بحيث تُطبق الأوامر المطلوبة أثناء الـ Timeout كما في نوافذ المدرب.

---

### 2.4 [عالي High] إغلاق المزادات `Auctions::close()` يحذف المزاد والصفقة عند أي خطأ مؤقت + غياب حجز الرصيد
- **المواضع:** [backend/app/Market/Auctions.php#L59-L149](file:///f:/Downloads/Legends/backend/app/Market/Auctions.php#L59-L149)
- **السبب والأثر:**
  - لا يتحقق `Auctions::bid()` من قيود الانتقال (`Transfers::check` مثل الحد الأدنى للتشكيلة أو سقف الصفقات بين الناديين) ولا يحجز مبلغ المزايدة من الرصيد.
  - عند انتهاء المزاد في `Auctions::close()` يلتقط الكود `catch (Throwable) { continue; }`. فإذا تصادف وقت نهاية المزاد مع تجميد اللاعب في مباراة حية (`MatchPrep::assertFree`) أو أي خطأ عارض، تفشل المحاولة لجميع المزايدين ثم ينفذ السطران 144–145 **حذفاً نهائياً لكل `auction_bids` و`transfer_listings`** وإغلاق المزاد بـ `price: 0`!
- **الإصلاح:** التحقق من قواعد الانتقال وحجز/تدقيق الأرصدة، وعند فشل التنفيذ في `close()` بسبب قفل المباراة (`MatchPrep`) يتم تأجيل `auction_ends_at` بدلاً من محو المزاد والمزايدات.

---

### 2.5 [عالي High] تحرير اللاعب بإنهاء العقد وهو مقفول في مباراة + تعارض حد قائمة البيع `Transfers::list`
- **المواضع:**
  - [backend/app/Economy/Contracts.php#L55-L77](file:///f:/Downloads/Legends/backend/app/Economy/Contracts.php#L55-L77)
  - [backend/app/Market/Transfers.php#L43](file:///f:/Downloads/Legends/backend/app/Market/Transfers.php#L43) و[backend/app/Market/Transfers.php#L101](file:///f:/Downloads/Legends/backend/app/Market/Transfers.php#L101)
- **السبب والأثر:**
  - `Contracts::end()` لا يستدعي `MatchPrep::assertFree([$playerId])` فيمكن إنهاء عقد لاعب داخل تشكيلة مباراة مجمّدة أو جارية، كما يخصم التعويض بـ `spend: false` مما يراكم ديوناً غير محدودة.
  - `Transfers::list()` يفحص `SquadFloor::assert` (مجموع 13 لاعباً بالمراكز) فقط وليس `min_squad` (16 لاعباً)، بينما يمنع `Buyer::sell` و`Transfers::check` البيع إذا كان النادي بـ 16 لاعباً؛ فيستطيع نادٍ يملك 16 لاعباً حجز قائمة البيع و`Buyer::room` بلاعبين لن يُباعوا.
  - كذلك `Transfers::offer()` يتحقق من `$to->user_id !== null` ولا يتحقق من `$from->user_id !== null`.
- **الإصلاح:** استدعاء `MatchPrep::assertFree([$playerId])` في `Contracts::end()`، والتحقق من `$from->user_id !== null` في `Transfers::offer()`، ومواءمة حد التشكيلة في `Transfers::list()` مع `min_squad`.

---

### 2.6 [عالي High] فجوات تجديد المواسم (`SeasonEnd`) ونقل ملكية الدوري عند حذف الحساب (`AccountDeletion`)
- **المواضع:**
  - [backend/app/Season/SeasonEnd.php#L28-L39](file:///f:/Downloads/Legends/backend/app/Season/SeasonEnd.php#L28-L39) و[backend/app/Season/SeasonEnd.php#L107-L166](file:///f:/Downloads/Legends/backend/app/Season/SeasonEnd.php#L107-L166)
  - [backend/app/League/Leaving.php#L40-L49](file:///f:/Downloads/Legends/backend/app/League/Leaving.php#L40-L49)
  - [backend/app/Auth/AccountDeletion.php#L13-L29](file:///f:/Downloads/Legends/backend/app/Auth/AccountDeletion.php#L13-L29) و[backend/database/migrations/2026_10_22_000001_create_league_tables.php#L19](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_22_000001_create_league_tables.php#L19)
- **السبب والأثر:**
  - `SeasonEnd::due()` يغلق الموسم فور انتهاء مباريات الدوري متجاهلاً بطولات التحالفات `alliance_tournaments` الجارية (`pending`/`running`).
  - `SeasonEnd::renew()` لا يصفر `players.bought_for` ولا `academy_season_id` (مما يضلل حساب أرباح `Buyer` في الموسم التالي)، ولا يحذف `auction_bids` (ولا تفعل `Leaving::leave()` ذلك)، ولا ينظف صفوف اللاعبين بلا نادٍ (`club_id = null`؛ وبسبب قيد `unique(['league_id', 'master_player_id'])` يُحرمون من الظهور في البول والأكاديمية للأبد)، ولا يعيد تعيين `clubs.morale`, `market_banned_until`, `leagues.pool_renewed_at`, `set_piece_takers`.
  - `AccountDeletion::delete()` تستدعي `Leaving::leave()` على `LeagueMembership` النشطة فقط؛ فلو أنشأ مستخدم دوريًا أو بطولة (مثل وضع القرعة) ولم يأخذ نادياً، يُحذف الحساب ويصبح `leagues.owner_id = NULL` عبر `nullOnDelete()` بدون نقل الملكية via `Leaving::handOver()`.
- **الإصلاح:** إضافة فحص بطولات التحالفات في `SeasonEnd::due()`, استكمال تنظيف الحقول والمزادات والصفوف اليتيمة في `SeasonEnd::renew()` و`Leaving::leave()`، وتمرير `Leaving::handOver()` لكل دوري يملكه المستخدم المحذوف حتى دون عضوية نادٍ.

---

## الحزمة (3): مشاكل الواجهة، الـ Service Worker، التسريبات، وتضاربات Google AdSense

### 3.1 [عالي High — حرج لـ Google AdSense] حقن كود AdSense على صفحات `404` والمصادقة والمباريات + `<AdSlot />` أثناء التحميل والفراغ
- **المواضع:**
  - [backend/deploy/docker/router.php#L159-L178](file:///f:/Downloads/Legends/backend/deploy/docker/router.php#L159-L178)
  - [website/src/lib/adsense.ts#L32-L88](file:///f:/Downloads/Legends/website/src/lib/adsense.ts#L32-L88) و[website/src/components/ads/AdSlot.vue#L8-L28](file:///f:/Downloads/Legends/website/src/components/ads/AdSlot.vue#L8-L28)
  - [website/src/pages/team/StatsPage.vue#L472](file:///f:/Downloads/Legends/website/src/pages/team/StatsPage.vue#L472)، [website/src/pages/leagues/LeagueHome.vue#L686](file:///f:/Downloads/Legends/website/src/pages/leagues/LeagueHome.vue#L686)، [website/src/pages/leagues/NewspaperPage.vue#L315](file:///f:/Downloads/Legends/website/src/pages/leagues/NewspaperPage.vue#L315)
  - [website/src/layouts/AppShell.vue#L325-L368](file:///f:/Downloads/Legends/website/src/layouts/AppShell.vue#L325-L368)
- **السبب والتضارب:**
  1. يضع `router.php:160` معرف الناشر الافتراضي `ca-pub-3803730964219444` ويحقن `<script async src="...adsbygoogle.js...">` في **كل** صفحات SPA التي يعيدها، بما فيها الاستجابات غير المعروفة (`! $found` حيث يُضاف `404` + `noindex` جنباً إلى جنب مع سكريبت AdSense!)، وصفحات الدخول والتسجيل والإدارة والمباريات الحية.
  2. في الواجهة، بمجرد حقن `adsbygoogle.js` في `document.head` عبر `adsense.ts` يبقى السكريبت محملاً طوال الجلسة حتى لو انتقل اللاعب إلى شاشة المباراة `SimMatch` أو صفحات الدخول.
  3. في `StatsPage.vue:472` و`LeagueHome.vue:686` و`NewspaperPage.vue:315` يوضع `<AdSlot />` في أسفل الصفحة **خارج** شرط اكتمال البيانات (`v-if`), فيظهر الإعلان أثناء حالة التحميل (`جارٍ التحميل...`) أو الخطأ أو الفراغ — وهو انتهاك مباشر لسياسة «إعلانات على شاشات بلا محتوى ناشر».
  4. في `AdSlot.vue:8-14` لا يوجد فحص إذا أُزيل المكوّن قبل انتهاء `await adsense()`، و`AppShell.vue` يستخدم `<Transition name="page">` بدون `mode="out-in"` مما يُبقي صفحتين بوحدتي إعلان معاً أثناء الانتقال.
  5. في `adsense.ts:76` لا تفحص `beforeReward` هل انتهت مهلة الـ 5 ثوانٍ (`if (settled) return`)، ما قد يطلق إعلان فيديو Google متأخراً فوق إعلان اللعبة البديل (`HouseAds`)، كما لم يُستدعَ `adConfig({ preloadAdBreaks: 'on' })`.
- **الإصلاح:** قصر حقن `adsbygoogle.js` في `router.php` (وإعدادات Auto Ads) على الصفحات العامة ذات المحتوى الصالح فقط (واستبعاد `404` والمسارات الخاصة/الدخول/المباريات تماماً)، وإدخال `<AdSlot />` في `StatsPage` و`LeagueHome` و`NewspaperPage` داخل شرط جاهزية المحتوى وعدم وجود خطأ، وإضافة حراس `unmounted` و`if (settled) return` في `adsense.ts`.

---

### 3.2 [عالي High] تسريبات WebSocket والـ Polling و`KeepAlive` وميكروفون الدردشة وUnity
- **المواضع:**
  - [website/src/match/useLiveMatch.ts#L121-L141](file:///f:/Downloads/Legends/website/src/match/useLiveMatch.ts#L121-L141) و[website/src/match/useLiveMatch.ts#L283-L288](file:///f:/Downloads/Legends/website/src/match/useLiveMatch.ts#L283-L288)
  - [website/src/components/match/UnityScene.vue#L78-L117](file:///f:/Downloads/Legends/website/src/components/match/UnityScene.vue#L78-L117)
  - [website/src/pages/SimMatch.vue#L453-L509](file:///f:/Downloads/Legends/website/src/pages/SimMatch.vue#L453-L509) و[website/src/App.vue#L8-L13](file:///f:/Downloads/Legends/website/src/App.vue#L8-L13) و[website/src/match/feed/MatchFeed.vue#L715-L727](file:///f:/Downloads/Legends/website/src/match/feed/MatchFeed.vue#L715-L727)
  - [website/src/pages/groups/GroupChat.vue#L167-L209](file:///f:/Downloads/Legends/website/src/pages/groups/GroupChat.vue#L167-L209)
- **السبب والأثر:**
  - `useLiveMatch::dispose()` لا يستدعي `sync.leave()` فتبقي قناة `match.{id}` مفتوحة على Echo بعد الخروج؛ كما أن `poll()` لا يملك علَم `disposed` فإذا عاد طلب شبكة قيد التنفيذ بعد الخروج يُعيد جدولة `setTimeout(poll, wait)` إلى ما لا نهاية. نفس مشكلة العودة بعد `await` موجودة في `SimMatch.vue:465-472`.
  - `UnityScene.vue`: إذا أغلق المستخدم الشاشة أثناء `await loadScript()` أو `await create()`, يكمل التحميل بعد الـ unmount ويُبقي نسخة WebGL نشطة ويشغل مؤقت `beat = setInterval(tickClock, 200)` دون توقف أو `Quit()`.
  - `SimMatch.vue:496-498`: انتهاء المباراة في الخلفية يستدعي `broadcast.end()` دون تصفير `broadcast.keep = false`, ما يبقي المكوّن عالقاً داخل `<KeepAlive>`. كما يفتقد `MatchFeed.vue` لخطاف `onDeactivated` لإيقاف `requestAnimationFrame` (60fps) و`bgTimer` (200ms) أثناء الخلفية.
  - `GroupChat.vue:170-209`: مغادرة الصفحة أثناء طلب إذن الميكروفون (`await getUserMedia`) تترك مجرى الصوت (`stream`) قيد التشغيل لعدم تهيئة `recorder` وقت `onBeforeUnmount`.
- **الإصلاح:** استدعاء `sync.leave()` في `dispose()`، ووضع حارس `disposed` بعد كل `await` في `useLiveMatch`, `SimMatch`, `UnityScene`, `GroupChat` (مع إيقاف مسارات `stream` إذا أُلغيت الصفحة أثناء انتظار الإذن)، وإغلاق `broadcast.keep = false` عند نهاية البث، وإضافة `onDeactivated`/`onActivated` في `MatchFeed.vue`.

---

### 3.3 [متوسط Medium] أخطاء الـ Service Worker (`sw.js`, `scripts/sw.mjs`) وتجاهل `?lang=en` ورابط تأكيد البريد
- **المواضع:**
  - [website/public/sw.js#L10-L77](file:///f:/Downloads/Legends/website/public/sw.js#L10-L77) و[website/scripts/sw.mjs#L10-L29](file:///f:/Downloads/Legends/website/scripts/sw.mjs#L10-L29)
  - [website/index.html#L28-L144](file:///f:/Downloads/Legends/website/index.html#L28-L144)
  - [backend/routes/web.php#L23-L24](file:///f:/Downloads/Legends/backend/routes/web.php#L23-L24) و[backend/app/Http/Controllers/AccountLinkController.php#L29-L34](file:///f:/Downloads/Legends/backend/app/Http/Controllers/AccountLinkController.php#L29-L34)
- **الميكانيكية والتضارب:**
  1. `sw.js:35-40` يستثني `/api/` و`/auth/` و`/downloads/` ولا يستثني `/email/` أو `/sanctum/`. والأسوأ في `sw.js:49`: أي رد تصفح غير `ok` (مثل `403`, `404`, `500`) يُستبدل بـ `200 OK /shell.html`.
  2. **تضارب رابط التحقق المنتهي:** مسار `/email/verify/{id}/{hash}` محمي بـ `middleware('signed')`. عند انتهاء الرابط يرمي Laravel استثناء 403 قبل وصول الطلب لـ `AccountLinkController::verify()` (أي لا يصل إلى التحويل `/login?verified=invalid`)، ثم يستبدل `sw.js` الخطأ `403` بـ `/shell.html` فيفتح الموقع على شاشة «غير موجودة» بدل رسالة `Login.vue:30`.
  3. `scripts/sw.mjs:20` يحسب الـ hash من اسم المسار النصي للأيقونات والخطوط والـ `webmanifest` و`brand/*.svg` بدل محتوى الملفات (فلا يتغير إصدار الكاش عند تحديثها)؛ وكاش `glm-media` لا يُنظف عند ترقية الـ SW؛ والسطر `sw.js:59` يفتقد `r.status === 200` (قد يفشل `cache.put` مع `206 Partial Content`).
  4. `scripts/sw.mjs:10` يأخذ `index.html` العربي كـ `shell.html` (قبل توليد النسخة الإنجليزية)، و`index.html:143` يفحص `localStorage` فقط ويتجاهل `?lang=en` في العنوان قبل إقلاع التطبيق.
- **الإصلاح:** استثناء `/email/` و`/sanctum/` في `sw.js`، قصر العودة لـ `SHELL` على انقطاع الشبكة فقط لا أخطاء `4xx`/`5xx`، معالجة `InvalidSignatureException` في Laravel بتحويل المتصفح إلى `/login?verified=invalid`، حساب الـ hash بمحتوى كل ملف في `sw.mjs`، وقراءة `?lang=en` في `index.html`.

---

### 3.4 [متوسط Medium] بقاء حالة الحساب السابق بعد الخروج/الحذف + `419` خارج `onError` + مشاكل الـ `404` واللغة
- **المواضع:**
  - [website/src/stores/auth.ts#L80-L97](file:///f:/Downloads/Legends/website/src/stores/auth.ts#L80-L97) و[website/src/pages/Profile.vue#L266-L268](file:///f:/Downloads/Legends/website/src/pages/Profile.vue#L266-L268)
  - [website/src/api/sim.ts#L210-L223](file:///f:/Downloads/Legends/website/src/api/sim.ts#L210-L223) و[website/src/api/sim.ts#L298-L305](file:///f:/Downloads/Legends/website/src/api/sim.ts#L298-L305)
  - [website/src/api/client.ts#L54-L72](file:///f:/Downloads/Legends/website/src/api/client.ts#L54-L72)
  - [website/src/pages/reading/ArticlePage.vue#L20-L24](file:///f:/Downloads/Legends/website/src/pages/reading/ArticlePage.vue#L20-L24) و[website/src/pages/reading/PublicNewspaperPage.vue#L22-L28](file:///f:/Downloads/Legends/website/src/pages/reading/PublicNewspaperPage.vue#L22-L28)
  - [website/src/components/SplashScreen.vue#L45-L50](file:///f:/Downloads/Legends/website/src/components/SplashScreen.vue#L45-L50) و[website/src/lib/ssr.ts#L6-L20](file:///f:/Downloads/Legends/website/src/lib/ssr.ts#L6-L20)
- **الميكانيكية:**
  - `auth.logout()` لا يمسح مخازن `useWallet`, `useSlot`, `useBoard`, ومفتاح `glm.league`؛ كما أن `Profile.vue:267` (بعد حذف الحساب `DELETE /auth/me`) يستدعي `auth.set(null)` فقط دون `auth.logout()` أو `rebootSession()`.
  - رموز مقاعد المحاكي (`glm.seat.*`) تبقى في `localStorage` بعد انتهاء المباريات، وإعادة المحاولة على `419` في `client.ts:54` تمرر عبر `fetch(again)` خارج معالج `onError`.
  - `ArticlePage.vue:22` و`PublicNewspaperPage.vue:26` تفحص `if (r.response.status === 404)` وهو كود ميّت لا يُنفذ لأن `client.ts:65` يرمي `ApiError`؛ فيظهر للمستخدم مربع خطأ بدل «غير موجود».
  - `leagueCall()` في `sim.ts:299` يفتقد ترويسة `'Accept-Language': locale.value`.
  - `SplashScreen.vue:49` يستدعي `rebootSession()` عند انتهاء مهلة 5 ثوانٍ فيقطع/يكرر طلب `/bootstrap` المشترك، و`ssr.ts:10` يعيّن `consumed = true` قبل التحقق من مطابقة اللغة والمسار.

---

## الحزمة (4): تضاربات الإعدادات، أمن إضافي (Medium/Low)، وتوافق قواعد البيانات

### 4.1 [متوسط Medium] سياسة CSP الإلزامية غير مفعلة فعلياً، وتجاوز حظر الحساب عبر البوت، وتعريض `/apps/` في Reverb
- **المواضع:**
  - [backend/app/Http/Security/SecurityPolicy.php#L24-L80](file:///f:/Downloads/Legends/backend/app/Http/Security/SecurityPolicy.php#L24-L80) و[backend/deploy/docker/Caddyfile#L33-L60](file:///f:/Downloads/Legends/backend/deploy/docker/Caddyfile#L33-L60)
  - [backend/app/Messenger/Replies.php#L149-L230](file:///f:/Downloads/Legends/backend/app/Messenger/Replies.php#L149-L230) و[backend/app/Messenger/ChatBridge.php#L47-L64](file:///f:/Downloads/Legends/backend/app/Messenger/ChatBridge.php#L47-L64)
  - [backend/deploy/vps/nginx-site.conf#L28-L35](file:///f:/Downloads/Legends/backend/deploy/vps/nginx-site.conf#L28-L35) و[backend/config/reverb.php#L86-L96](file:///f:/Downloads/Legends/backend/config/reverb.php#L86-L96)
- **الميكانيكية:**
  - الترويسة الإلزامية `ENFORCED_CSP` في `SecurityPolicy.php:24` لا تحتوي `script-src` ولا `default-src` ولا `connect-src` (موجودة فقط في `Content-Security-Policy-Report-Only`)، وبالمقابل لم تُحمَ ملفات `/crests/*.svg` في Caddy بترويسة `default-src 'none'; sandbox`.
  - الحساب المعلّق (`suspended_at !== null`) يمكنه مواصلة اللعب (الانتقالات، التشكيلة، أوامر المباريات، التوقعات) وإرسال رسائل للجروبات عبر ربط Telegram/WhatsApp لأن `Replies::answer()` و`ChatBridge::fromTelegram()` لا تفحصان `suspended_at`.
  - `nginx-site.conf:28` يستخدم `location ~ ^/apps?/` مما يفتح مسار API الخادم الداخلي `/apps/` على الإنترنت مع `allowed_origins: ['*']` وإيقاف تحديد المعدل في `reverb.php`.

---

### 4.2 [متوسط Medium] تضاربات الإعدادات (`game.crests`, `.env.example`, `OfficialAccounts`) وأخطاء المعاملات وPostgreSQL/SQLite
- **المواضع:**
  - [backend/config/game.php#L218-L227](file:///f:/Downloads/Legends/backend/config/game.php#L218-L227) و[backend/app/Data/Crests.php#L21-L30](file:///f:/Downloads/Legends/backend/app/Data/Crests.php#L21-L30)
  - [backend/.env.example#L64-L66](file:///f:/Downloads/Legends/backend/.env.example#L64-L66) و[backend/config/game.php#L569-L572](file:///f:/Downloads/Legends/backend/config/game.php#L569-L572) و[backend/app/Auth/OfficialAccounts.php#L33-L50](file:///f:/Downloads/Legends/backend/app/Auth/OfficialAccounts.php#L33-L50) و[backend/app/Auth/Username.php#L15](file:///f:/Downloads/Legends/backend/app/Auth/Username.php#L15)
  - [backend/app/League/MatchRunner.php#L86-L118](file:///f:/Downloads/Legends/backend/app/League/MatchRunner.php#L86-L118)
  - [backend/app/Wallet/Wallet.php#L77-L92](file:///f:/Downloads/Legends/backend/app/Wallet/Wallet.php#L77-L92) و[backend/app/Season/Achievements.php#L62-L77](file:///f:/Downloads/Legends/backend/app/Season/Achievements.php#L62-L77) و[backend/app/League/MatchResult.php#L101-L112](file:///f:/Downloads/Legends/backend/app/League/MatchResult.php#L101-L112)
  - [backend/app/Chat/ChatGroups.php#L203-L208](file:///f:/Downloads/Legends/backend/app/Chat/ChatGroups.php#L203-L208)
  - [backend/app/Database/PostgresConnection.php#L28-L37](file:///f:/Downloads/Legends/backend/app/Database/PostgresConnection.php#L28-L37) و[backend/app/Database/ImmediatePdo.php#L26-L45](file:///f:/Downloads/Legends/backend/app/Database/ImmediatePdo.php#L26-L45)
  - [backend/database/migrations/2026_10_26_000001_postgres_text_without_length.php#L13-L22](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_26_000001_postgres_text_without_length.php#L13-L22) و[backend/database/migrations/2026_10_27_000001_account_verification_and_google_picture.php#L17](file:///f:/Downloads/Legends/backend/database/migrations/2026_10_27_000001_account_verification_and_google_picture.php#L17)
- **التفاصيل:**
  - **تضارب `game.crests`:** تم وضع `'crests' => ['dir' => null, 'manifest' => null]` بالخطأ داخل `'economy' => ['ticket_levels' => ...]` في `config/game.php:224` بدل المستوى الجذري، فتعود `config('game.crests.dir')` و`config('game.crests.manifest')` دائماً بـ `null`.
  - **تضارب أسماء المطورين:** `.env.example` ما زال يعرض `OWNER_HAMZA_EMAIL`/`OWNER_SOLIMAN_EMAIL`، بينما `game.php:569` يعتمد `Owner-Sizar`/`Owner-Sliman` (`OWNER_SIZAR_EMAIL`/`OWNER_SLIMAN_EMAIL`). و`OfficialAccounts::claim` يحفظ اسماً بشرطة (`owner-sizar`) خلافاً لـ `Username::RULE` (`[A-Za-z0-9]`) ودون `DB::transaction()`.
  - **قفل `MatchRunner::claim()`:** يأخذ `pg_try_advisory_lock` ثم إذا فشل `Cache::add` يعود بـ `false` دون تحرير القفل حتى تغلق العملية.
  - **معاملات وأخطاء تزامن:** `Wallet::pay()` يفحص `season_cap` خارج المعاملة ولا يرفض `$coins <= 0`؛ `Achievements::award()` يكرر الإرسال للبريد عند التزامن؛ `MatchResult::upsetLoss()` يقرأ الرصيد خارج المعاملة وقد يرمي 409 وسط نتيجة المباراة؛ `ChatGroups::sendMedia()` يستدعي `ChatBridge::fromGame()` داخل المعاملة قبل commit.
  - **توافق PostgreSQL/SQLite:** `PostgresConnection::bindValues()` لا يمرر `PDO::PARAM_BOOL` (فلو مُررت `false` تتحول لنص فارغ `""`)؛ و`ImmediatePdo::commit()/rollBack()` يصفّران `$open` بعد `exec()`؛ وهجرة `2026_10_27` وما بعدها تعيد بعض الأعمدة مثل `users.email` إلى `varchar` محدودة الطول على PostgreSQL رغم هدف هجرة `2026_10_26` توحيدها كـ `text`.

---

### 4.3 [منخفض Low] ملاحظات كود متفرقة (Backend & Frontend)
1. [backend/app/Data/Crest.php#L40-L46](file:///f:/Downloads/Legends/backend/app/Data/Crest.php#L40-L46) + [backend/app/Http/Controllers/Api/DataEditorController.php#L162](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/DataEditorController.php#L162) + [backend/app/Http/Controllers/Api/DataController.php#L80](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/DataController.php#L80): استخدام `ENT_XML1` دون `ENT_QUOTES` داخل سمة مفردة `aria-label='$code'`، وعدم تقييد `code` بحروف وأرقام فقط، وعدم إرسال `Content-Security-Policy: default-src 'none'; sandbox` و`nosniff` على مخرج `DataController::crest()`.
2. [backend/app/Http/Controllers/Api/ChatController.php#L84-L89](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/ChatController.php#L84-L89) + [backend/app/Chat/ChatGroups.php#L194-L197](file:///f:/Downloads/Legends/backend/app/Chat/ChatGroups.php#L194-L197) + [backend/config/game.php#L805](file:///f:/Downloads/Legends/backend/config/game.php#L805): حفظ `getClientMimeType()` المرسلة من المتصفح بدل `$real` (`getMimeType()`) في المقاطع الصوتية، وعدم تطابق قائمة `video/mp4`/`video/ogg`/`application/ogg` مع `audio_mimes`.
3. [backend/app/Chat/ChatGroups.php#L149-L153](file:///f:/Downloads/Legends/backend/app/Chat/ChatGroups.php#L149-L153): `setAdmin()` تسمح لمشرف بسحب الإشراف من مؤسس المجموعة `owner_id` أو آخر مشرف.
4. [backend/app/Http/Controllers/Api/AdminController.php#L295](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/AdminController.php#L295) و[backend/routes/api.php#L384-L386](file:///f:/Downloads/Legends/backend/routes/api.php#L384-L386): قبول `//host` في `cta_url`، ووضع مسار `admin/access` خارج middleware `admin`.
5. [backend/app/Apps/AppReleases.php#L48-L69](file:///f:/Downloads/Legends/backend/app/Apps/AppReleases.php#L48-L69): إلحاق أجزاء الـ APK في `chunk()` خارج معاملة/قفل قد يكرر البيانات إذا تزامن رفع نفس الجزء.
6. [backend/app/League/FixtureMoves.php#L37-L57](file:///f:/Downloads/Legends/backend/app/League/FixtureMoves.php#L37-L57) و[backend/app/League/WeeklyQuests.php#L36-L56](file:///f:/Downloads/Legends/backend/app/League/WeeklyQuests.php#L36-L56) و[backend/app/Market/Pool.php#L151-L160](file:///f:/Downloads/Legends/backend/app/Market/Pool.php#L151-L160): فحص الطلبات في `FixtureMoves::propose()` قبل المعاملة (ومثله حساب `WeeklyQuests::view()` قبل القيد الفريد)، وفحص `Pool::due()` للدوريات غير النشطة (`waiting`).
7. [backend/app/Market/Academy.php#L93-L95](file:///f:/Downloads/Legends/backend/app/Market/Academy.php#L93-L95): مفتاح المعاملة `"academy:{$club->id}:{$masterId}"` بدون `seasonId`.
8. [backend/app/Content/PublicPages.php#L132](file:///f:/Downloads/Legends/backend/app/Content/PublicPages.php#L132): استخدام `preg_replace()` مباشرة مع `$head` بدل `preg_replace_callback()` (خطر تفسير `$0`/`\1` إن وُجدت في اسم دوري في `/news/{league}`).
9. [backend/app/Http/Controllers/Api/AuthController.php#L271-L275](file:///f:/Downloads/Legends/backend/app/Http/Controllers/Api/AuthController.php#L271-L275): دالة `resend()` تكشف رسالة خطأ البريد الداخلية فقط عند انتماء البريد لحسابات `OfficialAccounts` عند تعطل الإرسال.
10. [backend/deploy/docker/Caddyfile#L33-L60](file:///f:/Downloads/Legends/backend/deploy/docker/Caddyfile#L33-L60) و[backend/deploy/docker/router.php#L27-L45](file:///f:/Downloads/Legends/backend/deploy/docker/router.php#L27-L45): تمرير Caddy للملفات الثابتة يتجاوز تحويل النطاق الكانوني في `router.php`؛ و`router.php:27` يثق بـ `HTTP_X_FORWARDED_PROTO` مباشرة بدون قائمة `TRUSTED_PROXIES` (آمن خلف Nginx، لكنه خطر إن فُتح المنفذ 8000 مباشرة).
11. [website/src/match/feed/clips/sub.ts#L20-L23](file:///f:/Downloads/Legends/website/src/match/feed/clips/sub.ts#L20-L23) و[website/scripts/safe-html.mjs#L9-L26](file:///f:/Downloads/Legends/website/scripts/safe-html.mjs#L9-L26): `sub.ts` لا يمرر `e.outNo`/`e.inNo` على `esc()` داخل `led()`، وفاحص البناء `safe-html.mjs` يستثني كل `led(` ويفحص فقط `.innerHTML = \`...\`` المباشر.

---

## حالة فحص الحزم والاعتماديات (Dependencies Audit)

- **الواجهة (`website`):**
  - `npm audit --omit=dev` (اعتماديات التشغيل الفعلية): **`found 0 vulnerabilities`**.
  - `npm audit --audit-level=moderate` (أدوات التطوير والاختبار فقط `devDependencies`): **18 ثغرة (13 متوسطة، 5 حرجة)** في `happy-dom`، `tinypool`، `cross-spawn`، `@vitest/mocker`، `vitest`، `@vitest/coverage-v8`، `glob`، `minimatch`، `typescript-eslint`، `vue-tsc`، `vite`.
- **الخادم (`backend`):**
  - `composer audit --no-interaction`: **38 تنبيهاً أمنياً في 6 حزم**:
    - `laravel/framework`: 19 تنبيهاً (2 عالية: `CVE-2026-142610` / `PKSA-7567-ypy7-f3yn` استنزاف موارد عبر الأُسس الرقمية المتطرفة، و`CVE-2026-142612` / `PKSA-273f-gxck-7gpy` حجب خدمة عبر JSON مُصنّع؛ 15 متوسطة مثل `CVE-2026-142636`, `CVE-2026-142637`, `CVE-2026-142643`, `CVE-2026-142634`, `CVE-2026-142635`, `CVE-2026-142645`, `CVE-2026-142647`، و2 منخفضة).
    - `web-token/jwt-library` (تبعية لـ `minishlink/web-push`): 13 تنبيهاً.
    - `symfony/mailer`: 2 (`CVE-2026-133751`, `CVE-2026-133755`).
    - `symfony/routing`: 2 (`CVE-2026-133746`, `CVE-2026-133754`).
    - `symfony/http-kernel`: 1 (`CVE-2026-133743`).
    - `phpseclib/phpseclib`: 1.
  - فحص كاش المسارات `php artisan route:cache`: **نجح بخروج 0** (`Routes cached successfully.`) لأن Laravel 12 يغلّف closures في `routes/web.php` بـ `SerializableClosure`.

---

## نقاط تم التحقق من سلامتها (Verified Clean)

- **استعلامات SQL وتنفيذ الأوامر:** جميع مواضع `DB::raw`, `whereRaw`, `orderByRaw`, `selectRaw` في الخادم تستخدم تعبيرات ثابتة أو معاملات `?`؛ لا توجد دوال `eval`/`exec`/`shell_exec`/`system`/`unserialize`.
- **تواقيع Webhooks وOAuth:** Telegram يتحقق بـ `hash_equals()` على `X-Telegram-Bot-Api-Secret-Token`، وWhatsApp يتحقق بـ `hash_equals()` وHMAC-SHA256 على `X-Hub-Signature-256` مع الجسم الخام، وGoogle يتحقق من التوقيعات بـ RS256/JWKS و`email_verified === true`.
- **الصور والحقول الحساسة:** صور الملف الشخصي والإعلانات والمتجر والدردشة تمر عبر إعادة ترميز GD، و`User::$fillable` / `$hidden` تحمي الحقول الحساسة، ومجال الكوكيز يفرض `http_only` و`same_site: lax`، وCORS مغلق على نطاق الموقع.

---

## خطة التنفيذ المقترحة بالترتيب

1. **المرحلة 1 (عاجل — الأمن والبيئة):** إصلاح `Sessions::forget()` عبر `auth_version` مع `Redis` + حماية `/broadcasting/auth` و`Replies`/`ChatBridge` من الموقوفين + ضبط `APP_ENV=production` و`SIMULATOR_ENABLED=false` في الحاويات وقصر `is_dev` على المشرف + إغلاق `SSRF` Web Push وملكية الاشتراك + ربط مباريات `Intro` بصاحب الحساب.
2. **المرحلة 2 (عاجل — Google AdSense والواجهة والـ PWA):** إزالة حقن AdSense عن صفحات `404` والمصادقة والمباريات في `router.php` والواجهة، تقييد `<AdSlot />` داخل شروط اكتمال المحتوى، وإصلاح `beforeReward` في `adsense.ts`، ومعالجة `?next=` و`notificationclick` و`safeUrl()` و`sw.js` وتسريبات `useLiveMatch`/`UnityScene`/`GroupChat`/`logout`.
3. **المرحلة 3 (عالي — منطق اللعب والتزامن):** تأمين `idempotency_key` في الصناديق والمزادات والشرط الجزائي والمفاوضات والمباريات، نقل منطق `Friendlies`/`AdReward`/`CoachSlots`/`Transfers`/`Loans`/`Alliance`/`Simulator::advance` داخل `DB::transaction()`، تفعيل أوامر الـ Timeout في `MatchOrders::forMinute()`، وإصلاح `Auctions::close()` و`Contracts::end()` و`SeasonEnd` و`AccountDeletion`.
4. **المرحلة 4 (التبعيات والتنظيف):** نقل `'crests'` للجذر في `game.php`، تحديث `.env.example` وإصلاح `MatchRunner::claim()` و`PostgresConnection`/`ImmediatePdo` والملاحظات المنخفضة، وتشغيل `composer update` لسد ثغرات الحزم.
