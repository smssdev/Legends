import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../l10n/app_localizations.dart';
import '../../ui/theme.dart';
import '../../ui/widgets/action_bar.dart';
import '../../ui/widgets/console.dart';
import '../../ui/widgets/async_view.dart';
import '../../ui/widgets/glm_background.dart';
import '../../ui/tokens.g.dart';
import '../../ui/widgets/game_icons.dart';
import '../../ui/widgets/game.dart';
import '../../ui/widgets/glm_button.dart';
import '../../ui/widgets/glm_card.dart';
import '../../ui/widgets/kit.dart';
import '../../ui/widgets/motion.dart';
import 'flat_pitch.dart';
import 'squad_screen.dart';
import 'lineup_controller.dart';
import 'team_data.dart';
import '../leagues/shell.dart';
import '../../ui/widgets/target.dart';
import '../../ui/size_class.dart';

part 'lineup_screen_drag_row.dart';

/// [Sprint 17 F1] The lineup on a pitch (the web's Lineup): the formation from the book, the eleven at their slots and
/// the bench under it. A tap on a player then on another swaps them (between the pitch, the bench and the rest), any
/// outfield player in any line as the web allows (Sprint 27, 88%), the keeper in goal. «Automatic» lets the game pick.
class LineupScreen extends ConsumerStatefulWidget {
  const LineupScreen({super.key, required this.leagueId});

  final int leagueId;

  @override
  ConsumerState<LineupScreen> createState() => _LineupScreenState();
}

class _LineupScreenState extends ConsumerState<LineupScreen> {
  // [Sprint 59 F5] The draft lives in LineupEditor; the screen keeps only which player is picked.
  int? _picked;
  LineupDraft? _draft;

  /// [Sprint 60 F4] The lineup saves itself a moment after each change (as the site's), the approved draft's way.
  Timer? _autosave;

  void _changed() {
    _autosave?.cancel();
    _autosave = Timer(const Duration(milliseconds: 600), () => _save(quiet: true));
  }

  /// [Sprint 79 3.1] Leaving within the autosave's moment: the change is saved now (while ref still works), not lost.
  @override
  void deactivate() {
    if (_autosave?.isActive ?? false) {
      _autosave!.cancel();
      unawaited(_save(quiet: true));
    }
    super.deactivate();
  }

  @override
  void dispose() {
    _autosave?.cancel();
    super.dispose();
  }

  LineupEditor get _editor => ref.read(lineupEditorProvider(widget.leagueId).notifier);
  TeamData? get _team => ref.read(teamProvider(widget.leagueId)).value;
  String? get _formation => _draft?.formation;
  List<int>? get _starters => _draft?.starters;
  List<int>? get _bench => _draft?.bench;
  bool get _busy => _draft?.busy ?? false;

  /// [2026-11-09] The places on the pitch: the saved formation at the places the coach dragged it to (on the site), or
  /// another formation at its own.
  List<Slot> _slots(TeamData t, List<Formation> formations) => _formation == t.lineup.formation
      ? t.lineup.slots
      : formations.where((f) => f.name == _formation).firstOrNull?.slots ?? t.lineup.slots;

  void _pickFormation(String? f) {
    final t = _team;
    if (f != null && t != null) {
      _editor.formation(f, t.lineup);
      _changed();
    }
  }

  /// [Sprint 45 M4] A player dropped on another: the two swap (as two taps would).
  void _drop(int dragged, int onto) {
    if (dragged == onto) return;
    _picked = dragged;
    _tap(onto);
  }

  void _tap(int id) {
    unawaited(HapticFeedback.selectionClick());
    if (_picked == null) return setState(() => _picked = id);
    if (_picked == id) return setState(() => _picked = null);
    final t = _team;
    final a = _picked!;
    setState(() => _picked = null);
    if (t == null) return;
    final slots = _slots(t, ref.read(formationsProvider).value ?? const []);
    final done = _editor.swap(a, id, t.lineup, slots, (x) => t.players.where((p) => p.id == x).firstOrNull?.line);
    if (!done) return showGlmToast(context, L.of(context).keeperSlotOnly, error: true);
    _changed();
  }

  Future<void> _save({bool auto = false, bool quiet = false}) async {
    final t = _team;
    if (t == null) return;
    // [2026-11-09] The ten outfield places go with the lineup, as the site sends them: without them the server would
    // forget the places the coach dragged his players to on the site.
    final positions = [
      for (final s in _slots(t, ref.read(formationsProvider).value ?? const <Formation>[]).skip(1)) [s.x, s.y],
    ];
    final editor = _editor;
    final e = await editor.save(t.lineup, auto: auto, positions: positions.length == 10 ? positions : null);
    if (!mounted) return;
    // [Sprint 79 3.1] A change made while this save was on its way: saved in its turn.
    if (e == null && editor.keptChange) return _changed();
    if (e == null) {
      if (!quiet) showGlmToast(context, L.of(context).saved);
    } else {
      showGlmToast(context, e.fields.values.firstOrNull ?? e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = L.of(context);
    final team = ref.watch(teamProvider(widget.leagueId));
    final edited = ref.watch(lineupEditorProvider(widget.leagueId));
    _draft = edited ?? (team.value == null ? null : LineupDraft.of(team.value!.lineup));
    final formations = ref.watch(formationsProvider).value ?? const <Formation>[];
    // [Sprint 60 F4] Saving is automatic: the main action is the game's own lineup.
    final auto = GlmButton(
      label: l.autoLineup,
      block: true,
      loading: _busy,
      icon: const Icon(Icons.auto_awesome_rounded),
      onPressed: _busy ? null : () => _save(auto: true),
    );
    return Scaffold(
      appBar: GameBar(title: Text(l.lineup)),
      body: GlmBackground(
        wide: true,
        child: AsyncView(
          value: team,
          onRetry: () => ref.invalidate(teamProvider(widget.leagueId)),
          data: (t) => LayoutBuilder(
            builder: (context, box) {
              final wide = !GlmFit.isNarrow(box.maxWidth);
              // [Sprint 73 D3] A phone held sideways: the bench in rows 48 high, so more of it shows in its column.
              final dense = wide && GlmFit.shortOf(context);
              final slots = _slots(t, formations);
              final others = t.players.where((p) => !_starters!.contains(p.id) && !_bench!.contains(p.id)).toList();
              final formation = GlmCard(
                padding: const EdgeInsets.fromLTRB(14, 6, 14, 6),
                child: Row(
                  children: [
                    if (wide) ...[const IconTile(Icons.grid_view_rounded, size: 34), const SizedBox(width: 10)],
                    Flexible(
                      child: Text(l.formation, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleMedium),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        isExpanded: true,
                        initialValue: formations.any((f) => f.name == _formation) ? _formation : null,
                        hint: Text(_formation ?? ''),
                        decoration: const InputDecoration(
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          filled: false,
                        ),
                        items: [
                          for (final f in formations)
                            DropdownMenuItem(
                              value: f.name,
                              child: Text(
                                f.label,
                                textDirection: TextDirection.ltr,
                                style: glmText(GlmType.title, fontFamily: GlmFonts.numbers, fontWeight: FontWeight.w800),
                              ),
                            ),
                        ],
                        onChanged: _pickFormation,
                      ),
                    ),
                  ],
                ),
              );
              final hint = Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 4, 0),
                child: Row(
                  children: [
                    Icon(Icons.touch_app_rounded, size: 16, color: context.palette.textMuted),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(l.dragHint, style: glmText(GlmType.caption, color: context.palette.textMuted)),
                    ),
                  ],
                ),
              );
              final pitch = _Pitch(
                slots: slots,
                starters: _starters!,
                team: t,
                picked: _picked,
                onTap: _tap,
                onDrop: _drop,
                horizontal: false,
              );
              final lists = [
                GameHeader(l.bench, icon: Icons.event_seat_rounded),
                for (final (i, id) in _bench!.indexed)
                  if (t.byId(id) case final p?)
                    FadeSlideIn(
                      index: i,
                      child: _DragRow(player: p, selected: _picked == id, onTap: () => _tap(id), onDrop: (d) => _drop(d, id), dense: dense),
                    ),
                if (others.isNotEmpty) ...[
                  GameHeader(l.reserve, icon: Icons.groups_rounded),
                  for (final p in others)
                    _DragRow(player: p, selected: _picked == p.id, onTap: () => _tap(p.id), onDrop: (d) => _drop(d, p.id), dense: dense),
                ],
              ];
              if (!wide) {
                return Column(
                  children: [
                    Expanded(
                      child: ListView(
                        padding: const EdgeInsets.all(12),
                        children: [formation, hint, const SizedBox(height: 10), pitch, ...lists],
                      ),
                    ),
                    SafeArea(
                      top: false,
                      child: Padding(padding: const EdgeInsets.all(12), child: auto),
                    ),
                  ],
                );
              }
              // [Sprint 60 F4] The approved draft's lineup (Lineup.html): the pitch at the screen's height in the middle, the
              // same flat pitch as the tactics', the formations in a column at one side, the bench and the rest in a column
              // at the other, and every action in the bar at the foot, the game's own lineup the main one.
              return Padding(
                padding: const EdgeInsets.all(8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      child: GlmCard(
                        padding: const EdgeInsets.all(GlmSpace.sm),
                        child: ListView(
                          padding: EdgeInsets.zero,
                          children: [
                            GlmSectionTitle(l.formation),
                            const SizedBox(height: GlmSpace.xs),
                            Wrap(
                              spacing: GlmSpace.xs,
                              runSpacing: GlmSpace.xs,
                              children: [
                                for (final f in formations)
                                  ChoiceChip(
                                    label: Text(f.label, textDirection: TextDirection.ltr),
                                    selected: f.name == _formation,
                                    onSelected: (_) => _pickFormation(f.name),
                                  ),
                              ],
                            ),
                            hint,
                            const SizedBox(height: GlmSpace.sm),
                            // The lineup's other pages, by their names (no circle without a name).
                            Wrap(
                              children: [
                                GlmActionItem(
                                  icon: const GameIcon(GameGlyph.tactics, size: 24),
                                  label: l.tactics,
                                  onTap: () => context.push('/leagues/${widget.leagueId}/tactics'),
                                ),
                                GlmActionItem(
                                  icon: const GameIcon(GameGlyph.specialists, size: 24),
                                  label: l.specialists,
                                  onTap: () => context.push('/leagues/${widget.leagueId}/specialists'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    pitch,
                    const SizedBox(width: 8),
                    Expanded(
                      child: GlmCard(
                        padding: const EdgeInsets.all(GlmSpace.sm),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Expanded(
                              child: ListView(padding: EdgeInsets.zero, children: lists),
                            ),
                            const SizedBox(height: GlmSpace.sm),
                            // The approved draft's main action at the screen's foot, at its end: the game's own lineup.
                            auto,
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

class _Pitch extends StatelessWidget {
  const _Pitch({
    required this.slots,
    required this.starters,
    required this.team,
    required this.picked,
    required this.onTap,
    required this.onDrop,
    this.horizontal = false,
  });

  /// A player dropped on a player of the eleven: (the one dragged, the one there).
  final void Function(int dragged, int onto) onDrop;

  final List<Slot> slots;
  final List<int> starters;
  final TeamData team;
  final int? picked;
  final ValueChanged<int> onTap;

  /// Lying across a landscape screen: my goal at the reading start, attacking toward its end.
  final bool horizontal;

  @override
  Widget build(BuildContext context) {
    // [Sprint 60 F4] The one pitch of the lineup and the tactics (flat_pitch.dart), at the approved drafts' 68:105.
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final body = FlatPitch(
      horizontal: horizontal,
      child: LayoutBuilder(
        builder: (context, box) {
          // [Sprint 73 D3] The eleven placed together, none over another's name (flat_pitch.dart placeEleven).
          final token = PitchDisc.sizeOn(box.biggest);
          final n = slots.length < starters.length ? slots.length : starters.length;
          final at = placeEleven(slots.sublist(0, n), box.biggest, token, rtl: rtl, horizontal: horizontal);
          return Stack(
            children: [
              for (var i = 0; i < n; i++)
                if (team.byId(starters[i]) case final pl?)
                  AnimatedPositioned(
                    duration: const Duration(milliseconds: 280),
                    curve: Curves.easeOutCubic,
                    left: at[i].dx,
                    top: at[i].dy,
                    width: token.width,
                    child: _Token(
                      player: pl,
                      line: slots[i].line,
                      width: token.width,
                      picked: picked == pl.id,
                      onTap: () => onTap(pl.id),
                      onDrop: (d) => onDrop(d, pl.id),
                    ),
                  ),
            ],
          );
        },
      ),
    );
    return horizontal ? body : AspectRatio(aspectRatio: 68 / 105, child: body);
  }
}

/// A player on the pitch: his shirt in his line's colour with his rating on it, and his surname under it.
class _Token extends StatelessWidget {
  const _Token({
    required this.player,
    required this.line,
    required this.width,
    required this.picked,
    required this.onTap,
    required this.onDrop,
  });

  final Player player;
  final double width;
  final String line;
  final bool picked;
  final VoidCallback onTap;
  final ValueChanged<int> onDrop;

  @override
  Widget build(BuildContext context) {
    Widget shirt({bool lit = false, bool ghost = false}) => Opacity(
      opacity: ghost ? .35 : 1,
      child: PitchDisc(player: player, line: line, lit: picked || lit, width: width),
    );
    // [Sprint 45 M4] Dragged straight away on the pitch; a player dropped on him swaps with him, his shirt lit gold.
    return DragTarget<int>(
      onWillAcceptWithDetails: (d) => d.data != player.id,
      onAcceptWithDetails: (d) => onDrop(d.data),
      builder: (context, over, _) => Draggable<int>(
        data: player.id,
        feedback: Material(
          type: MaterialType.transparency,
          child: Transform.scale(scale: 1.2, child: shirt(lit: true)),
        ),
        childWhenDragging: shirt(ghost: true),
        onDragStarted: HapticFeedback.selectionClick,
        // [Sprint 65 F3] A 48 target around the shirt (it is drawn 45 high).
        child: GlmTarget(
          child: GestureDetector(
            onTap: onTap,
            behavior: HitTestBehavior.opaque,
            child: AnimatedScale(
              scale: picked || over.isNotEmpty ? 1.15 : 1,
              duration: const Duration(milliseconds: 160),
              child: shirt(lit: over.isNotEmpty),
            ),
          ),
        ),
      ),
    );
  }
}
