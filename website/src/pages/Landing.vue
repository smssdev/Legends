<script setup lang="ts">
import Icon from '../components/Icon.vue'
// [X59] The visitor's home page: bilingual features, match engine breakdown, featured coaching articles, guide sections, and FAQ.
import Character from '../components/characters/Character.vue'
import UiCard from '../components/ui/UiCard.vue'
import { ENGINE_PILLARS, FAQ, FEATURED_ARTICLES, FEATURED_GUIDES, FEATURES, STEPS, WHY } from '../content/landing'
import { emblemSrc, locale } from '../lib/i18n'
import { SCREENS, screenSrc } from '../lib/screens'
import { ref } from 'vue'

const heroPic = screenSrc('landing')
const heroSeen = ref(false)
</script>

<template>
  <div class="landing -mx-3 -mt-5 flex flex-col md:-mx-6">
    <!-- The hero: the stadium at night, the promise and the entry doors. -->
    <section class="hero theme-night relative overflow-hidden px-4 py-14 text-center md:py-24">
      <!-- [Sprint 87 F3] The painted front: the three coaches in their stadium, faded in once it has come (the page never
           waits for it), under a veil that keeps the words readable. -->
      <img
        v-if="heroPic"
        :src="heroPic"
        alt=""
        aria-hidden="true"
        class="hero-art"
        :class="{ on: heroSeen }"
        :width="SCREENS.landing?.[0]"
        :height="SCREENS.landing?.[1]"
        decoding="async"
        fetchpriority="low"
        @load="heroSeen = true"
      />
      <div class="relative mx-auto flex max-w-3xl flex-col items-center gap-5">
        <AppImage
          :src="emblemSrc"
          alt="Game Legend Manager"
          class="size-28 drop-shadow-[0_10px_30px_rgba(245,184,46,0.35)] md:size-36"
          :size="144"
          eager
        />
        <h1 class="flex flex-col items-center leading-tight">
          <span class="font-display text-2xl font-extrabold uppercase tracking-[0.12em] md:text-3xl" dir="ltr"
            >Game Legend <span class="text-gold">Manager</span></span
          >
          <span v-if="locale === 'ar'" class="text-sm font-bold text-text-soft">المدرب الأسطورة</span>
        </h1>
        <span class="rounded-pill bg-gold/15 px-4 py-1 text-sm font-bold text-gold">{{ $t('لعبة إدارة كرة قدم عربية مجانية') }}</span>
        <p class="font-display text-4xl font-extrabold leading-tight md:text-6xl">
          {{ $t('دوريك. فريقك.') }} <span class="text-gold">{{ $t('أسطورتك.') }}</span>
        </p>
        <p class="max-w-xl text-lg text-text-soft">
          {{ $t('درّب ناديك المفضل ضد أصحابك في دوريات خاصة، وأدر كل مباراة مباشرة لحظة بلحظة، من الجوال أو الكمبيوتر.') }}
        </p>
        <div class="flex flex-wrap justify-center gap-3">
          <RouterLink to="/register" class="flex h-12 items-center rounded-lg bg-gold px-7 text-lg font-bold text-on-gold">{{
            $t('ابدأ مجاناً')
          }}</RouterLink>
          <RouterLink to="/guide" class="flex h-12 items-center rounded-lg border border-text/25 px-7 font-bold">{{
            $t('طريقة اللعب')
          }}</RouterLink>
          <RouterLink to="/articles" class="flex h-12 items-center rounded-lg border border-text/25 px-7 font-bold">{{
            $t('المقالات')
          }}</RouterLink>
        </div>
        <RouterLink to="/download" class="flex min-h-touch items-center gap-2 rounded-full bg-surface/70 px-5 text-sm font-bold"
          ><Icon name="sim" :size="16" class="inline-block align-[-3px]" /> {{ $t('حمّل التطبيق: أندرويد وآيفون') }}</RouterLink
        >
        <div class="flex items-end justify-center gap-1">
          <Character model="A1" mood="joy" class="w-24 md:w-28" />
          <Character model="A2" mood="cheer" class="w-24 md:w-28" />
          <Character model="A3" mood="idle" class="w-20 md:w-24" />
        </div>
        <RouterLink to="/login" class="flex min-h-touch items-center text-sm text-text-muted"
          >{{ $t('عندك حساب؟') }} <b class="ms-1 text-gold">{{ $t('سجّل الدخول') }}</b></RouterLink
        >
      </div>
    </section>

    <div class="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-12">
      <!-- What is in the game. -->
      <section class="flex flex-col gap-5" aria-labelledby="l-features">
        <div class="flex flex-col gap-2 text-center">
          <h2 id="l-features" class="font-display text-3xl font-extrabold">{{ $t('كل ما يحتاجه مدرب حقيقي') }}</h2>
          <p class="text-text-soft">{{ $t('إدارة كاملة لناديك، بواجهة بسيطة تتنقل فيها بسهولة.') }}</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article v-for="f in FEATURES" :key="f.title.ar" class="flex flex-col gap-2 rounded-2xl border border-text/10 bg-surface p-5">
            <span class="grid size-11 place-items-center rounded-full bg-brand text-xl text-on-gold shadow-md" aria-hidden="true">{{
              f.icon
            }}</span>
            <h3 class="font-bold">{{ f.title[locale] }}</h3>
            <p class="text-sm leading-relaxed text-text-soft">{{ f.body[locale] }}</p>
          </article>
        </div>
      </section>

      <!-- How the match engine and tactics decide results. -->
      <section class="flex flex-col gap-5" aria-labelledby="l-engine">
        <div class="flex flex-col gap-2 text-center">
          <h2 id="l-engine" class="font-display text-3xl font-extrabold">
            {{ locale === 'ar' ? 'كيف تُحسم المباراة في المدرب الأسطورة؟' : 'How matches and tactics are decided in GLM' }}
          </h2>
          <p class="text-text-soft">
            {{
              locale === 'ar'
                ? 'نظام محاكاة متوازن يكافئ القراءة التكتيكية وإدارة التشكيلة والميزانية على مدار الموسم.'
                : 'A balanced simulation engine that rewards tactical reading, squad rotation and club economics across the season.'
            }}
          </p>
        </div>
        <div class="grid gap-4 md:grid-cols-3">
          <UiCard v-for="p in ENGINE_PILLARS" :key="p.title.ar">
            <h3 class="font-display text-lg font-extrabold text-gold">{{ p.title[locale] }}</h3>
            <p class="text-sm leading-relaxed text-text-soft">{{ p.body[locale] }}</p>
          </UiCard>
        </div>
      </section>

      <!-- How to start. -->
      <section class="flex flex-col gap-5" aria-labelledby="l-steps">
        <h2 id="l-steps" class="text-center font-display text-3xl font-extrabold">{{ $t('ابدأ في أربع خطوات') }}</h2>
        <ol class="grid gap-3 md:grid-cols-4">
          <li v-for="(s, i) in STEPS" :key="s.title.ar" class="flex flex-col gap-2 rounded-2xl bg-surface p-5">
            <span class="font-numbers text-3xl font-extrabold text-gold">{{ i + 1 }}</span>
            <h3 class="font-bold">{{ s.title[locale] }}</h3>
            <p class="text-sm leading-relaxed text-text-soft">{{ s.body[locale] }}</p>
          </li>
        </ol>
      </section>

      <!-- Featured original coaching articles & guide shortcuts. -->
      <section class="flex flex-col gap-5" aria-labelledby="l-articles">
        <div class="flex flex-col gap-2 text-center">
          <h2 id="l-articles" class="font-display text-3xl font-extrabold">
            {{ locale === 'ar' ? 'مكتبة المدرب: مقالات التكتيك والإدارة' : 'Coaching library: tactics and club guides' }}
          </h2>
          <p class="text-text-soft">
            {{
              locale === 'ar'
                ? 'مقالات أصلية تشرح الخطط الهجومية، الضغط والإيقاع، السوق، التدريب وإدارة المباراة المباشرة.'
                : 'In-depth guides covering attacking plans, pressing triangles, transfers, training and live match management.'
            }}
          </p>
        </div>
        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <UiCard v-for="a in FEATURED_ARTICLES" :key="a.slug">
            <RouterLink :to="`/articles/${a.slug}`" class="flex flex-col gap-2">
              <h3 class="font-bold text-gold hover:underline">{{ a.title[locale] }}</h3>
              <p class="text-sm leading-relaxed text-text-soft">{{ a.summary[locale] }}</p>
            </RouterLink>
          </UiCard>
        </div>
        <div class="flex flex-wrap justify-center gap-2">
          <RouterLink
            v-for="g in FEATURED_GUIDES"
            :key="g.id"
            :to="`/guide/${g.id}`"
            class="flex min-h-touch items-center rounded-pill border border-text/15 bg-surface px-4 text-sm font-bold hover:border-gold"
            >{{ locale === 'ar' ? g.ar : g.en }}</RouterLink
          >
        </div>
        <RouterLink to="/articles" class="flex min-h-touch items-center self-center font-bold text-gold">{{
          locale === 'ar' ? 'تصفّح جميع المقالات' : 'Browse all articles'
        }}</RouterLink>
      </section>

      <!-- Why GLM. -->
      <section
        class="grid gap-3 rounded-2xl border border-gold/30 bg-surface p-6 md:grid-cols-3"
        :aria-label="$t('لماذا المدرب الأسطورة؟')"
      >
        <div v-for="w in WHY" :key="w.title.ar" class="flex flex-col gap-1">
          <b class="text-gold">{{ w.title[locale] }}</b>
          <p class="text-sm text-text-soft">{{ w.body[locale] }}</p>
        </div>
      </section>

      <!-- The common questions. -->
      <section class="flex flex-col gap-4" aria-labelledby="l-faq">
        <h2 id="l-faq" class="text-center font-display text-3xl font-extrabold">{{ $t('أسئلة شائعة') }}</h2>
        <div class="mx-auto flex w-full max-w-3xl flex-col gap-2">
          <details v-for="f in FAQ" :key="f.q.ar" class="rounded-xl bg-surface px-4">
            <summary class="flex min-h-touch cursor-pointer items-center font-bold">{{ f.q[locale] }}</summary>
            <p class="pb-4 leading-relaxed text-text-soft">{{ f.a[locale] }}</p>
          </details>
        </div>
        <div class="flex flex-wrap justify-center gap-4">
          <RouterLink to="/guide" class="flex min-h-touch items-center font-bold text-gold">{{
            $t('الدليل الكامل: طريقة اللعب')
          }}</RouterLink>
          <RouterLink to="/about" class="flex min-h-touch items-center font-bold text-text-soft hover:text-gold">{{
            $t('من نحن')
          }}</RouterLink>
          <RouterLink to="/contact" class="flex min-h-touch items-center font-bold text-text-soft hover:text-gold">{{
            $t('تواصل معنا')
          }}</RouterLink>
        </div>
      </section>

      <!-- The last call. -->
      <section class="flex flex-col items-center gap-4 text-center">
        <h2 class="font-display text-3xl font-extrabold">{{ $t('ناديك ينتظر مدربه') }}</h2>
        <RouterLink to="/register" class="flex h-12 items-center rounded-lg bg-gold px-7 text-lg font-bold text-on-gold">{{
          $t('أنشئ حسابك مجاناً')
        }}</RouterLink>
      </section>
    </div>
  </div>
</template>

<style scoped>
.hero {
  background:
    url('/art/pattern-star.svg') center / 40px 40px repeat,
    radial-gradient(ellipse 80% 60% at 50% 30%, color-mix(in srgb, var(--color-brand) 45%, transparent), transparent 70%),
    linear-gradient(180deg, color-mix(in srgb, var(--color-bg-deep) 35%, transparent), var(--color-bg-deep)),
    url('/art/stadium-blur-1920.webp') center / cover no-repeat;
  background-blend-mode: soft-light, normal, normal, normal;
}
.hero-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 30%;
  opacity: 0;
  transition: opacity 0.8s ease;
  mask-image: linear-gradient(180deg, black 55%, transparent);
}
.hero-art.on {
  opacity: 0.45;
}
</style>
