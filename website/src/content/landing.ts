export type Lang = 'ar' | 'en'

export const FEATURES = [
  {
    icon: '◎',
    title: { ar: 'مباراة حية تديرها لحظة بلحظة', en: 'A live match you manage minute by minute' },
    body: {
      ar: 'تابع مباراتك دقيقة بدقيقة، وبدّل لاعبيك وغيّر تكتيكك أثناء اللعب، وخصمك يرى ما يحدث في الملعب لا خطتك.',
      en: 'Follow every minute live, make substitutions and adjust your tactics in real time while your tactical secrets stay hidden from the opponent.',
    },
  },
  {
    icon: '⚑',
    title: { ar: 'دوريات خاصة مع أصحابك', en: 'Private leagues with your friends' },
    body: {
      ar: 'أنشئ دورياً بكود، وادعُ أصحابك برابط على واتساب، وتنافسوا على الدوري والكأس كل موسم.',
      en: 'Create a league with an invite code, bring your friends with one link, and battle for the league title and the cup every season.',
    },
  },
  {
    icon: '♟',
    title: { ar: 'تكتيك له معنى', en: 'Tactics that decide matches' },
    body: {
      ar: 'خطة اللعب، والضغط، والأسلوب، والإيقاع، والرقابة، ومصيدة التسلل. التكتيك يغيّر طريقة لعب فريقك، فيكون للأضعف رد على الأقوى.',
      en: 'Attacking plan, pressing, style, tempo, marking and offside trap. Tactics reshape how your team plays, giving the underdog a real answer.',
    },
  },
  {
    icon: '⇄',
    title: { ar: 'سوق انتقالات حي', en: 'A living transfer market' },
    body: {
      ar: 'اشترِ من السوق ومن المدربين الآخرين، واعرض لاعبيك للبيع، وأرسل الكشاف يبحث لك عن المواهب.',
      en: 'Sign players from the market or rival managers, list your own squad members for sale, and send your scout after rising talent.',
    },
  },
  {
    icon: '▲',
    title: { ar: 'التدريب والجهاز الفني', en: 'Training and coaching staff' },
    body: {
      ar: 'تعاقد مع مدرب لكل خط، ودرّب لاعبيك ليتطوروا حسب أعمارهم وإمكانياتهم.',
      en: 'Hire specialist coaches for every line and run targeted training sessions to grow young players before their peak.',
    },
  },
  {
    icon: '▣',
    title: { ar: 'ملعبك وأموال ناديك', en: 'Your stadium and club finances' },
    body: {
      ar: 'ابنِ المدرجات وأرضية الملعب ومنشأة التدريب، واختر الراعي المناسب، وأدر ميزانية ناديك.',
      en: 'Expand the stands, upgrade the pitch and training complex, pick sponsors, and balance income against wages across the season.',
    },
  },
  {
    icon: '▶',
    title: { ar: 'مشهد المباراة والمعلق', en: 'Live match view and commentary' },
    body: {
      ar: 'شاهد كل هجمة على ملعب متحرك، مع تعليق مكتوب ومعلق صوتي بالإنجليزية، وإعادة فورية لأبرز اللقطات.',
      en: 'Watch every attack unfold on an animated pitch with written play-by-play, English audio commentary and instant highlight replays.',
    },
  },
  {
    icon: '✦',
    title: { ar: 'المدرب المساعد', en: 'Built-in assistant coach' },
    body: {
      ar: 'مساعدك في كل شاشة: يشرح لك أي جزء من اللعبة، ويقرأ أرقام فريقك وينصحك، والقرار لك.',
      en: 'Always available on every screen: explains every system in the game, reads your squad numbers and offers advice while leaving every decision to you.',
    },
  },
] as const

export const STEPS = [
  {
    title: { ar: 'أنشئ حسابك', en: 'Create your account' },
    body: {
      ar: 'بحساب Google بنقرة، أو بثلاث خانات: الاسم واسم المستخدم وكلمة المرور.',
      en: 'Join in seconds with Google or just three fields: your name, username and password.',
    },
  },
  {
    title: { ar: 'أنشئ دورياً أو انضم بكود', en: 'Create or join a league' },
    body: {
      ar: 'دوري خاص بأصحابك، تختار فيه عدد الفرق وأوقات المباريات.',
      en: 'Start a private league with friends and set the number of teams and daily match schedule.',
    },
  },
  {
    title: { ar: 'جهّز ناديك', en: 'Build your club' },
    body: {
      ar: 'اختر ناديك المفضل، ورتّب التشكيلة، واضبط التكتيك، وابدأ التدريب.',
      en: 'Pick your favourite club, set your starting eleven, tune your tactics and begin training.',
    },
  },
  {
    title: { ar: 'عِش المباراة', en: 'Manage on matchday' },
    body: {
      ar: 'ادخل المباراة مباشرة وأدرها، أو اتركها تُلعب بخطتك وتابع ملخصها بعدها.',
      en: 'Step onto the touchline live during matches or let your instructions run and review the full report afterwards.',
    },
  },
] as const

export const WHY = [
  {
    title: { ar: 'عربية من الأساس', en: 'Built Arabic-first and bilingual' },
    body: {
      ar: 'صُممت بالعربية أولاً: الواجهة والتعليق المكتوب بالعربية، ومعها الإنجليزية، وأسماء اللاعبين بالإنجليزية كما هي.',
      en: 'Crafted from the ground up with full Arabic and English interfaces, commentary and coaching guides.',
    },
  },
  {
    title: { ar: 'مجانية بالكامل بلا شراء فوز', en: '100% free with zero pay-to-win' },
    body: {
      ar: 'بلا اشتراك، والكوينز لا تُباع بمال حقيقي الآن: الفوز بقرارك التكتيكي وتخطيطك لا بمحفظتك.',
      en: 'No paid power boosts and no selling victories: tactical preparation, squad depth and timing win titles.',
    },
  },
  {
    title: { ar: 'على أي جهاز بنفس الحساب', en: 'Play anywhere with one account' },
    body: {
      ar: 'من المتصفح على الجوال والكمبيوتر وتطبيق أندرويد، وحسابك ودورياتك نفسها أينما دخلت.',
      en: 'Run your club seamlessly across desktop browsers, mobile web and Android using the exact same account.',
    },
  },
] as const

export const ENGINE_PILLARS = [
  {
    title: { ar: 'محرك محاكاة حتمي وعادل على الخادم', en: 'Server-authoritative deterministic match engine' },
    body: {
      ar: 'تُحسب كل دقيقة وركلة وبطاقة على الخادم نفسه بذات القواعد للجميع، مع إمكانية إعادة مشاهدة أي مباراة بالتوقيت والأحداث ذاتها تماماً، ودون كشف ضغطك أو إيقاعك أو أدوار خطوطك للخصم.',
      en: 'Every minute, shot and foul is simulated on the server under the same rules for all managers, so matches replay identically for everyone and your hidden pressing, tempo and line instructions stay private.',
    },
  },
  {
    title: { ar: 'معادلات واضحة للتكتيك والانسجام واللياقة', en: 'Deep interplay between tactics, fitness and chemistry' },
    body: {
      ar: 'المرتدة، الكرات الطويلة، التمرير، الأطراف، والتسديد من بعيد تتفاعل مع تشكيلة الفريق وملاءمة كل لاعب لمركزه الأصلي وحالة اللياقة والروح المعنوية وترابط الجنسيات والأندية.',
      en: 'Counter-attacks, long balls, passing, wing play and long shots interact directly with your formation, out-of-position penalties, stamina bands, morale and national or club chemistry links.',
    },
  },
  {
    title: { ar: 'اقتصاد متكامل للمواسم والبطولات', en: 'Complete multi-season club economy and cups' },
    body: {
      ar: 'أدر سقف الأجور وعقود اللاعبين وأعمال البناء في المدرجات والملعب والأكاديمية، ونافس في الدوري والكأس وبطولات التحالفات وصحف الدوريات الأسبوعية.',
      en: 'Balance wages, transfers, loans, stadium expansions and youth academy prospects across league campaigns, knockout cups, alliance tournaments and weekly press reports.',
    },
  },
] as const

export const FEATURED_ARTICLES = [
  {
    slug: 'five-attacking-plans',
    title: { ar: 'الخطط الهجومية الخمس: كيف تختار طريقك إلى المرمى', en: 'The five attacking plans: how to choose your way to goal' },
    summary: {
      ar: 'المرتدة والكرات الطويلة والتمرير والأطراف والتسديد من بعيد: متى تنجح كل خطة، ومتى تنقلب عليك.',
      en: 'Counter-attack, long balls, passing, wings and long shots: when each plan works and how to counter it.',
    },
  },
  {
    slug: 'pressing-style-tempo',
    title: { ar: 'الضغط والأسلوب والإيقاع: المثلث الخفي', en: 'Pressing, style and tempo: the hidden tactical triangle' },
    summary: {
      ar: 'القرارات التكتيكية التي لا يراها خصمك قبل المباراة، وكيف تجعلها تعمل في اتجاه واحد.',
      en: 'The hidden sliders your opponent never sees before kick-off and how to keep them working in harmony.',
    },
  },
  {
    slug: 'building-a-squad',
    title: { ar: 'بناء التشكيلة: العمق قبل النجوم', en: 'Building a squad: depth before stars' },
    summary: {
      ar: 'لماذا يحميك التدوير وتغطية المراكز في نهاية الموسم أكثر من شراء نجم واحد بميزانيتك كلها.',
      en: 'Why squad rotation and backup options across every line win late-season rounds more reliably than one marquee signing.',
    },
  },
  {
    slug: 'managing-a-live-match',
    title: { ar: 'إدارة المباراة المباشرة: متى تتدخل ومتى تصبر', en: 'Managing a live match: when to act and when to wait' },
    summary: {
      ar: 'قراءة أرقام السيطرة والتسديدات، وتوقيت التبديلات الخمسة، وتعديل الإيقاع عند التقدم أو التأخر.',
      en: 'Reading momentum, possession and fatigue in real time, and using your five substitutions at the right minute.',
    },
  },
  {
    slug: 'selling-in-the-market',
    title: { ar: 'السوق والبيع والشراء: متى تبيع لاعبك بأفضل ثمن', en: 'The transfer market: timing sales and spotting value' },
    summary: {
      ar: 'كيف تُسعّر العقود وتراقب عمر اللاعب وإمكاناته لتنمية ميزانية ناديك بلا إفلاس.',
      en: 'How age curves, potential and contract timing affect player valuation so you fund upgrades sustainably.',
    },
  },
  {
    slug: 'private-league-with-friends',
    title: { ar: 'الدوري الخاص مع الأصدقاء: إعداد موسم متوازن', en: 'Running a balanced private league with friends' },
    summary: {
      ar: 'اختيار عدد الفرق وتوقيت الجولات والصحيفة والتصريحات لجعل المنافسة حماسية طوال الموسم.',
      en: 'Picking team count, round schedules, press headlines and friendly banter for an exciting full season.',
    },
  },
] as const

export const FEATURED_GUIDES = [
  { id: 'tactics', ar: 'التكتيك والخطط', en: 'Tactics & plans' },
  { id: 'squad', ar: 'اللاعبون والتشكيلة', en: 'Squad & lineup' },
  { id: 'training', ar: 'التدريب والجهاز الفني', en: 'Training & staff' },
  { id: 'market', ar: 'السوق والكشاف', en: 'Market & scout' },
  { id: 'stadium', ar: 'الملعب والمالية', en: 'Stadium & finance' },
  { id: 'match', ar: 'المباراة المباشرة', en: 'Live match' },
] as const

export const FAQ = [
  {
    q: { ar: 'هل اللعبة مجانية؟', en: 'Is the game free to play?' },
    a: {
      ar: 'نعم. تموّلها الإعلانات، والكوينز تُكسب داخل اللعبة ولا تُباع بمال حقيقي الآن. وإن بدأ بيعها يوماً كُتبت شروطه في «الشروط والأحكام» قبله.',
      en: 'Yes. The game is free and ad-supported, and coins are earned in-game with no real-money pay-to-win.',
    },
  },
  {
    q: { ar: 'هل أحتاج إلى تحميل تطبيق؟', en: 'Do I need to download an app?' },
    a: {
      ar: 'لا. تعمل من المتصفح على الجوال والكمبيوتر، ويمكنك تثبيتها على الشاشة الرئيسية كتطبيق أو تحميل نسخة أندرويد.',
      en: 'No. You can play directly in desktop or mobile browsers, install it as a web app, or download the Android APK.',
    },
  },
  {
    q: { ar: 'ماذا لو فاتتني مباراة؟', en: 'What happens if I miss kick-off?' },
    a: {
      ar: 'تُلعب وحدها بتشكيلتك وتكتيكك، وتجد عند عودتك ملخصاً سريعاً لما فاتك وتقريراً كاملاً للمباراة.',
      en: 'Your club plays automatically with your saved lineup and instructions, and a full match report waits when you return.',
    },
  },
  {
    q: { ar: 'كم نادياً أدرّب؟', en: 'How many clubs can I manage?' },
    a: {
      ar: 'حتى 8 أندية في دوريات مختلفة، تُفتح فتحاتها تدريجياً مع عمر حسابك ونشاطك.',
      en: 'You can manage clubs across multiple leagues simultaneously as additional career slots unlock with account age.',
    },
  },
  {
    q: { ar: 'هل الأندية واللاعبون حقيقيون؟', en: 'Are the clubs and players real?' },
    a: {
      ar: 'الأسماء مستوحاة لأغراض اللعب فقط، والمدرب الأسطورة لعبة مستقلة غير تابعة لأي نادٍ أو دوري أو اتحاد.',
      en: 'Names are included solely for gameplay simulation; Game Legend Manager is independent and not affiliated with any club or league.',
    },
  },
  {
    q: { ar: 'بأي لغة اللعبة؟', en: 'Which languages are supported?' },
    a: {
      ar: 'بالعربية والإنجليزية، ويمكنك التبديل بينهما في أي لحظة من أي شاشة.',
      en: 'Full Arabic and English interfaces, guides and coaching articles — switchable at any time.',
    },
  },
] as const

export const DOWNLOAD_OVERVIEW = {
  heading: { ar: 'حمّل لعبة المدرب الأسطورة على جوالك', en: 'Download Game Legend Manager on your phone' },
  intro: {
    ar: 'نفس حسابك ونفس دورياتك في الموقع والتطبيق: العب من المتصفح أو ثبّت اللعبة على أندرويد وآيفون وتابع مبارياتك وتشكيلتك من أي مكان.',
    en: 'One account across web, Android and iOS: play directly in the browser or install on your home screen to manage your club from anywhere.',
  },
  androidTitle: { ar: 'تطبيق أندرويد الرسمي', en: 'Official Android app (APK)' },
  androidBody: {
    ar: 'نزّل ملف APK مباشرة من خادمنا، وتحدّث الإشعارات الفورية والتشكيلة والمباريات الحية بملء الشاشة دون قيود متجر.',
    en: 'Download the signed APK directly from our server for full-screen matchday management and instant notifications.',
  },
  iosTitle: { ar: 'التثبيت على آيفون وآيباد (Safari PWA)', en: 'Install on iPhone and iPad (Safari PWA)' },
  iosBody: {
    ar: 'افتح الموقع في متصفح Safari ثم اضغط زر المشاركة واختر «إضافة إلى الشاشة الرئيسية» لتعمل اللعبة كتطبيق مستقل بنفس السرعة والحساب.',
    en: 'Open the site in Safari, tap Share, and choose "Add to Home Screen" for a native app experience with the same account.',
  },
} as const
