// [Sprint 63 G5] No pictographs in the app's interface: every UI symbol uses GlmIcon (tool/brand/icons).
// Scans lib/ (excluding l10n/ and *.g.dart), allowing match fan reactions where emoji are intentional.
import 'dart:io';

final _emoji = RegExp(
  r'[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{25A0}-\u{25FF}\u{2300}-\u{23FF}]',
  unicode: true,
);
const _reactions = {
  'lib/features/match/live_state.dart',
  'lib/features/match/live_screen_social.dart',
  'lib/features/match/live_screen_broadcast.dart',
  'lib/features/groups/chat_screen.dart',
  'lib/features/match/feed/clips_corner.dart',
};

void main() {
  final bad = <String>[];
  for (final f in Directory('lib').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart'))) {
    final rel = f.path.replaceAll('\\', '/');
    if (rel.startsWith('lib/l10n/') || rel.contains('/gen/') || rel.endsWith('.g.dart') || _reactions.contains(rel)) continue;
    final src = f.readAsLinesSync().where((l) => !RegExp(r'^\s*(//|\*|/\*)').hasMatch(l)).join('\n');
    final hits = _emoji.allMatches(src).length;
    if (hits > 0) bad.add('$rel: $hits');
  }
  if (bad.isNotEmpty) {
    stderr.writeln('emoji: a symbol on a screen must use GlmIcon, not an emoji:\n  ${bad.join('\n  ')}');
    exitCode = 1;
    return;
  }
  stdout.writeln('emoji: OK');
}
