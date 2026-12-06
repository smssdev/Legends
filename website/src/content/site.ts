// [X82] The site's own accounts and its credit line, in one place (the footer, PublicFooter.vue, reads them).
// A social account without its real address stays null, and the footer shows no button for it: never a made-up link.

/** The game's email, for the coaches' problems and ideas (the address the game's own emails come from). */
export const EMAIL = 'game.legend.manager@gmail.com'

export type Social = { key: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x' | 'whatsapp'; name: string; url: string | null }

export const SOCIALS: Social[] = [
  { key: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/groups/gamelegendmanager?locale=ar_AR' },
  { key: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/gamelegendmanager/' },
  { key: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/@matchzone100' },
  { key: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/@GameLegendManager' },
  // [X102] The owner's (2026-11-09): the game's X account and its WhatsApp channel.
  { key: 'x', name: 'X', url: 'https://x.com/gamelegendtv' },
  { key: 'whatsapp', name: 'WhatsApp', url: 'https://whatsapp.com/channel/0029VbDeTYZ9MF8wLnWPrD1g' },
]

/**
 * «Made with ♥ by …»: the team's name and where it links. An address starting with / is a page of the game; a full
 * https:// address opens in a new tab [X98: the team's own site, the developers' page is gone]. Change these two lines to rename it.
 */
// [Sprint 77 1.1] nesr.site is gone (X77): the team's link is the game's own «من نحن» (Sprint 76).
export const TEAM = { name: 'GLM Team', url: '/about' }
