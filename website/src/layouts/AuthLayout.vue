<script setup lang="ts">
import Icon from '../components/Icon.vue'
// Sign-in screens (docs/design/legends-ui: WebLogin, MobileLogin, WebRegister, MobileRegister):
// on the computer the brand on one side and the form on the other; on the phone the form alone.
// [X32] In Legends' signature: our blurred stadium under an emerald glow and the star lattice, the form on a panel.
// [X56] The stadium side is a night poster in both looks (theme-night); the form follows the coach's look.
// [X57] The privacy policy and the terms under every form.
import LegalLinks from '../components/LegalLinks.vue'
import PublicFooter from '../components/PublicFooter.vue'
import { emblemSrc } from '../lib/i18n'
</script>

<template>
  <div>
    <div class="auth-grid grid min-h-dvh md:grid-cols-2">
      <aside class="auth-art theme-night relative hidden overflow-hidden md:flex md:flex-col md:justify-center md:gap-6 md:p-14">
        <AppImage
          :src="emblemSrc"
          alt="Game Legend Manager"
          class="auth-emblem relative size-48 drop-shadow-[0_10px_30px_rgba(245,184,46,0.35)]"
          :size="192"
          eager
        />
        <h2 class="auth-title relative font-display text-5xl font-extrabold leading-tight">
          {{ $t('دوريك. فريقك.') }}<br /><span class="text-gold">{{ $t('أسطورتك.') }}</span>
        </h2>
        <p class="auth-more relative text-lg text-text-soft">{{ $t('درّب ناديك المفضل ضد أصحابك، وعِش كل مباراة لحظة بلحظة.') }}</p>
        <ul class="auth-more relative flex flex-col gap-3 text-text-soft">
          <li class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-full bg-brand text-on-gold shadow-md"
              ><Icon name="target" :size="18" class="inline-block align-[-3px]" /></span
            >{{ $t('مباراة حية: تبدّل وتغيّر تكتيكك لحظياً') }}
          </li>
          <li class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-full bg-brand text-on-gold shadow-md"
              ><Icon name="flag" :size="18" class="inline-block align-[-3px]" /></span
            >{{ $t('دوريات خاصة بكود مع أصحابك') }}
          </li>
          <li class="flex items-center gap-3">
            <span class="flex size-9 items-center justify-center rounded-full bg-brand text-on-gold shadow-md"
              ><Icon name="star" :size="16" /></span
            >{{ $t('أندية ولاعبون حقيقيون، ودوري وكأس كل موسم') }}
          </li>
        </ul>
      </aside>
      <main class="auth-main relative flex flex-col justify-center overflow-hidden px-4 py-8 md:px-14">
        <!-- On the phone the stadium tops the form. -->
        <div class="auth-top pointer-events-none absolute inset-x-0 top-0 h-72 md:hidden" aria-hidden="true" />
        <div class="auth-panel relative mx-auto flex w-full max-w-md flex-col gap-5 rounded-2xl p-5 md:p-7">
          <RouterLink to="/" class="auth-brand flex items-center gap-3 md:hidden">
            <BrandMark />
          </RouterLink>
          <RouterView />
          <LegalLinks />
        </div>
      </main>
    </div>
    <!-- [X90] The game's footer here too, as on every screen. -->
    <PublicFooter />
  </div>
</template>

<style scoped>
.auth-art {
  background:
    url('/art/pattern-star.svg') center / 40px 40px repeat,
    radial-gradient(ellipse 80% 60% at 60% 30%, color-mix(in srgb, var(--color-brand) 45%, transparent), transparent 70%),
    linear-gradient(180deg, color-mix(in srgb, var(--color-bg-deep) 35%, transparent), var(--color-bg-deep)),
    url('/art/stadium-blur-1920.webp') center / cover no-repeat;
  background-blend-mode: soft-light, normal, normal, normal;
}
.auth-art::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: 0;
  width: 3px;
  background: linear-gradient(180deg, transparent, var(--color-brand-light), var(--color-gold), transparent);
}
.auth-top {
  background:
    linear-gradient(180deg, transparent 40%, var(--color-bg)),
    radial-gradient(ellipse 90% 70% at 50% 20%, color-mix(in srgb, var(--color-brand) 40%, transparent), transparent 70%),
    url('/art/stadium-blur-900.webp') center top / cover no-repeat;
}
/* [Sprint 80 R1] A phone on its side (the game is sideways only): the brand a narrow column beside the form, the
   form compact and scrolled inside its own column, so the screen never scrolls as a whole. */
@media (orientation: landscape) and (max-height: 520px) {
  .auth-grid {
    grid-template-columns: minmax(0, 34%) minmax(0, 1fr);
    height: 100dvh;
    min-height: 0;
  }
  .auth-art {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: var(--space-md);
    padding: var(--space-lg);
    text-align: center;
  }
  .auth-emblem {
    width: 6.5rem;
    height: 6.5rem;
  }
  .auth-title {
    font-size: var(--text-headline, 1.5rem);
  }
  .auth-more,
  .auth-top,
  .auth-brand {
    display: none;
  }
  .auth-main {
    justify-content: flex-start;
    overflow-y: auto;
    padding: var(--space-md) var(--space-lg);
  }
  .auth-panel {
    gap: var(--space-md);
    padding: var(--space-lg);
    max-width: 30rem;
  }
  .auth-panel :deep(h1) {
    font-size: 1.5rem;
  }
}
/* [Sprint 81] The form is the stadium's glass: a floodlight's emerald pool behind it, the blur over the ground, a lit
   edge along the top. */
.auth-main::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(55% 45% at 50% 30%, color-mix(in srgb, var(--color-brand) 16%, transparent), transparent 70%),
    radial-gradient(40% 35% at 50% 100%, color-mix(in srgb, var(--color-gold) 7%, transparent), transparent 70%);
}
.auth-panel {
  background: linear-gradient(180deg, color-mix(in srgb, var(--color-brand) 12%, transparent), transparent 90px), var(--glass-fill);
  border: 1px solid var(--glass-edge);
  border-top: 3px solid var(--color-brand-light);
  box-shadow:
    0 -6px 24px -12px var(--color-brand-light),
    0 30px 60px -30px color-mix(in srgb, var(--color-shade) 90%, transparent);
  -webkit-backdrop-filter: blur(var(--glass-blur));
  backdrop-filter: blur(var(--glass-blur));
}
html.light .auth-main::before {
  display: none;
}
</style>
