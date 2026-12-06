import '../../ui/widgets/glm_icon.dart';
import '../../ui/tokens.g.dart';

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/app_localizations.dart';
import '../../ui/theme.dart';
import '../../ui/widgets/async_view.dart';
import '../../ui/widgets/glm_background.dart';
import '../../ui/widgets/glm_button.dart';
import '../../ui/widgets/glm_card.dart';
import '../leagues/page.dart';
import '../leagues/widgets.dart' show when;
import '../social/social_data.dart';

class NewspaperScreen extends ConsumerWidget {
  const NewspaperScreen({super.key, required this.leagueId});

  final int leagueId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l = L.of(context);
    return screenPage(
      l.newspaper,
      AsyncView(
        value: ref.watch(newspaperProvider(leagueId)),
        onRetry: () => ref.invalidate(newspaperProvider(leagueId)),
        data: (d) {
          final p = context.palette;
          final e = d.edition;
          final articles = d.articles;
          final pending = d.pending;
          Future<void> decide(int id, bool publish) async {
            await tryAction(context, () => ref.read(socialRepositoryProvider).decide(leagueId, id, publish));
            ref.invalidate(newspaperProvider(leagueId));
          }

          return ListView(
            padding: const EdgeInsets.all(12),
            children: [
              if (e == null)
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Text(
                    l.noEdition,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: p.textMuted),
                  ),
                )
              else ...[
                for (final s in e.stories)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: GlmCard(
                      gold: true,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text(s.title, style: context.text.titleMedium),
                          Text(s.text, style: TextStyle(color: p.textMuted)),
                        ],
                      ),
                    ),
                  ),
                SectionTitle(l.roundResults(e.round)),
                GlmCard(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  child: Column(
                    children: [
                      for (final r in e.results)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(r.home, textDirection: TextDirection.ltr, textAlign: TextAlign.start),
                              ),
                              Text(
                                '${r.homeGoals} - ${r.awayGoals}',
                                textDirection: TextDirection.ltr,
                                style: const TextStyle(fontFamily: GlmFonts.numbers, fontWeight: FontWeight.w800),
                              ),
                              Expanded(
                                child: Text(r.away, textDirection: TextDirection.ltr, textAlign: TextAlign.end),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
                if (e.coach case final c?) ...[
                  const SizedBox(height: 8),
                  ListTile(
                    // [Sprint 63 G5] The coach of the round's mark from the icon set (it was an emoji).
                    leading: GlmIcon(GlmIcons.crown, size: 26, color: context.palette.gold),
                    title: Text(l.coachOfRound),
                    subtitle: Text('${c.coach.name} · ${c.club}'),
                  ),
                ],
              ],
              const SizedBox(height: 8),
              if (d.isOwner && pending.isNotEmpty) ...[
                SectionTitle(l.pendingArticles),
                for (final a in pending)
                  GlmCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(a.title, style: context.text.titleMedium),
                        Text(a.body),
                        Text(a.author.name, style: glmText(GlmType.caption, color: p.textMuted)),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: GlmButton(label: l.publish, onPressed: () => decide(a.id, true)),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: GlmButton(label: l.reject, variant: GlmButtonVariant.outline, onPressed: () => decide(a.id, false)),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 8),
              ],
              SectionTitle(l.articles),
              for (final a in articles)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: GlmCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(a.title, style: context.text.titleMedium),
                        const SizedBox(height: 4),
                        Text(a.body),
                        const SizedBox(height: 4),
                        Text(
                          [a.author.name, if (DateTime.tryParse(a.at) != null) when(context, DateTime.parse(a.at).toLocal())].join(' · '),
                          style: glmText(GlmType.caption, color: p.textMuted),
                        ),
                      ],
                    ),
                  ),
                ),
              if (!d.wroteThisRound)
                GlmButton(
                  label: l.writeArticle,
                  variant: GlmButtonVariant.outline,
                  icon: const Icon(Icons.edit_rounded),
                  onPressed: () => _write(context, ref, d.max),
                ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _write(BuildContext context, WidgetRef ref, int max) async {
    final l = L.of(context);
    final title = TextEditingController(), body = TextEditingController();
    final send = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      // [Sprint 79 4.2] On a phone held sideways (360 high) with its keyboard up, the form scrolls instead of overflowing.
      builder: (ctx) => SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(16, 0, 16, MediaQuery.of(ctx).viewInsets.bottom + 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(
              controller: title,
              maxLength: 120,
              decoration: InputDecoration(labelText: l.articleTitle),
            ),
            TextField(
              controller: body,
              maxLength: max,
              minLines: 4,
              maxLines: 10,
              decoration: InputDecoration(labelText: l.articleBody),
            ),
            const SizedBox(height: 8),
            GlmButton(label: l.send, block: true, onPressed: () => Navigator.pop(ctx, true)),
          ],
        ),
      ),
    );
    if (send == true && context.mounted) {
      final r = await tryAction(context, () => ref.read(socialRepositoryProvider).write(leagueId, title.text.trim(), body.text.trim()));
      if (r != null && context.mounted) showGlmToast(context, l.articleSent);
      if (context.mounted) ref.invalidate(newspaperProvider(leagueId));
    }
    title.dispose();
    body.dispose();
  }
}
