import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../data/places_repository.dart';
import '../domain/place_models.dart';

final allPlacesProvider = FutureProvider.autoDispose.family<List<PlaceModel>, String>((ref, query) {
  return ref.watch(placesRepositoryProvider).searchPlaces(q: query.isEmpty ? null : query);
});

class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  String? _selectedCategoryId;
  String _searchQuery = '';
  int _visibleCount = 0;
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<PlaceModel> _applyFilters(List<PlaceModel> places) {
    return places.where((p) {
      if (_selectedCategoryId != null && p.category.id != _selectedCategoryId) {
        return false;
      }
      if (_searchQuery.isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        if (!p.name.toLowerCase().contains(q) &&
            !p.district.name.toLowerCase().contains(q) &&
            !p.category.name.toLowerCase().contains(q)) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final categoriesAsync = ref.watch(categoriesProvider);
    final allPlacesAsync = ref.watch(allPlacesProvider(_searchQuery));

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(allPlacesProvider(_searchQuery));
            await ref.read(allPlacesProvider(_searchQuery).future);
          },
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        Text(
                          'HiddenLima',
                          style: Theme.of(context).textTheme.displayLarge?.copyWith(
                                color: AppColors.forestGreen,
                                fontSize: 24,
                              ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: AppColors.white,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(LucideIcons.mapPin, size: 13, color: AppColors.forestGreen),
                              const SizedBox(width: 5),
                              Text(
                                'Lima Metropolitana',
                                style: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Descubre lo que Lima esconde.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      controller: _searchController,
                      onChanged: (val) => setState(() => _searchQuery = val.trim()),
                      decoration: InputDecoration(
                        hintText: 'Buscar lugares, distritos o temas...',
                        hintStyle: const TextStyle(fontSize: 13.5),
                        prefixIcon: const Icon(LucideIcons.search, size: 20),
                        suffixIcon: _searchQuery.isNotEmpty
                            ? IconButton(
                                icon: const Icon(LucideIcons.x, size: 18),
                                onPressed: () {
                                  _searchController.clear();
                                  setState(() => _searchQuery = '');
                                },
                              )
                            : null,
                        filled: true,
                        fillColor: AppColors.white,
                        contentPadding: const EdgeInsets.symmetric(vertical: 14),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: SizedBox(
                height: 48,
                child: categoriesAsync.when(
                  data: (categories) => ShaderMask(
                    shaderCallback: (Rect bounds) {
                      return const LinearGradient(
                        begin: Alignment.centerLeft,
                        end: Alignment.centerRight,
                        colors: [Colors.white, Colors.white, Colors.transparent],
                        stops: [0.0, 0.90, 1.0],
                      ).createShader(bounds);
                    },
                    blendMode: BlendMode.dstIn,
                    child: ListView.separated(
                      padding: const EdgeInsets.only(left: 20, right: 32),
                      scrollDirection: Axis.horizontal,
                      itemCount: categories.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (context, index) {
                        final cat = categories[index];
                        final isSelected = _selectedCategoryId == cat.id;
                        return ChoiceChip(
                          label: Text(cat.name),
                          selected: isSelected,
                          selectedColor: AppColors.forestGreen,
                          backgroundColor: AppColors.white,
                          side: BorderSide(
                            color: isSelected ? AppColors.forestGreen : AppColors.border,
                            width: 1,
                          ),
                          labelStyle: TextStyle(
                            color: isSelected ? AppColors.white : AppColors.charcoal,
                            fontWeight: FontWeight.w500,
                          ),
                          onSelected: (selected) {
                            setState(() => _selectedCategoryId = selected ? cat.id : null);
                          },
                        );
                      },
                    ),
                  ),
                  loading: () => const SizedBox.shrink(),
                  error: (_, __) => const SizedBox.shrink(),
                ),
              ),
            ),
            ...allPlacesAsync.when(
              data: (places) {
                final filtered = _applyFilters(places);
                if (filtered.isEmpty) {
                  return [
                    const SliverToBoxAdapter(
                      child: Padding(
                        padding: EdgeInsets.all(40),
                        child: Center(child: Text('No hay lugares con estos filtros.')),
                      ),
                    ),
                  ];
                }

                final featured = filtered.where((p) => p.isFeatured).take(10).toList();
                final featuredIds = featured.map((e) => e.id).toSet();
                final hiddenGems = filtered
                    .where((p) => p.isHiddenGem && !featuredIds.contains(p.id))
                    .toList();
                final hiddenIds = hiddenGems.map((e) => e.id).toSet();
                final weekend = filtered
                    .where((p) => p.isWeekendPick && !featuredIds.contains(p.id) && !hiddenIds.contains(p.id))
                    .toList();
                final weekendIds = weekend.map((e) => e.id).toSet();
                final remainingPlaces = filtered
                    .where((p) => !featuredIds.contains(p.id) && !hiddenIds.contains(p.id) && !weekendIds.contains(p.id))
                    .toList();
                final visiblePlaces = remainingPlaces.take(_visibleCount).toList();

                return [
                  if (featured.isNotEmpty) ...[
                    _sectionHeader(context, 'Lugares destacados', 'Selección editorial de Lima'),
                    _horizontalPlaceList(featured),
                  ],
                  if (hiddenGems.isNotEmpty) ...[
                    _sectionHeader(context, 'Rincones poco conocidos', 'Joyas ocultas por descubrir'),
                    _horizontalPlaceList(hiddenGems),
                  ],
                  if (weekend.isNotEmpty) ...[
                    _sectionHeader(context, 'Planes de fin de semana', 'Ideales para recorrer sin prisa'),
                    _horizontalPlaceList(weekend),
                  ],
                  if (remainingPlaces.isNotEmpty)
                    _sectionHeader(context, 'Más lugares por descubrir', 'Explora el resto del catálogo (${remainingPlaces.length})'),
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    sliver: SliverList.separated(
                      itemCount: visiblePlaces.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 12),
                      itemBuilder: (context, index) => SizedBox(
                        height: 295,
                        child: _EditorialPlaceCard(place: visiblePlaces[index]),
                      ),
                    ),
                  ),
                  if (_visibleCount < remainingPlaces.length)
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                        child: OutlinedButton(
                          onPressed: () => setState(() => _visibleCount += 10),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.forestGreen,
                            side: const BorderSide(color: AppColors.forestGreen),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          child: Text(
                            'Ver más (${remainingPlaces.length - _visibleCount} restantes)',
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                        ),
                      ),
                    ),
                  const SliverToBoxAdapter(child: SizedBox(height: 24)),
                ];
              },
              loading: () => [
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(40),
                    child: Center(child: CircularProgressIndicator()),
                  ),
                ),
              ],
              error: (err, _) => [
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text('Error cargando lugares: $err'),
                  ),
                ),
              ],
            ),
          ],
        ),
        ),
      ),
    );
  }

  SliverToBoxAdapter _sectionHeader(BuildContext context, String title, String subtitle) {
    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: Theme.of(context).textTheme.headlineMedium),
            const SizedBox(height: 2),
            Text(subtitle, style: Theme.of(context).textTheme.bodyMedium),
          ],
        ),
      ),
    );
  }

  SliverToBoxAdapter _horizontalPlaceList(List<PlaceModel> items) {
    return SliverToBoxAdapter(
      child: SizedBox(
        height: 280,
        child: ListView.separated(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          scrollDirection: Axis.horizontal,
          itemCount: items.length,
          separatorBuilder: (_, __) => const SizedBox(width: 16),
          itemBuilder: (context, index) => _EditorialPlaceCard(place: items[index]),
        ),
      ),
    );
  }
}

class _EditorialPlaceCard extends StatelessWidget {
  final PlaceModel place;

  const _EditorialPlaceCard({required this.place});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => context.push('/places/${place.id}'),
      child: Container(
        width: (MediaQuery.of(context).size.width - 56).clamp(240.0, 290.0),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: AppColors.border),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                SizedBox(
                  height: 155,
                  width: double.infinity,
                  child: place.coverImageUrl != null
                      ? CachedNetworkImage(
                          imageUrl: resolveMediaUrl(place.coverImageUrl!),
                          fit: BoxFit.cover,
                          filterQuality: FilterQuality.high,
                          placeholder: (_, __) => Container(color: AppColors.ivory),
                          errorWidget: (_, __, ___) => Container(
                            color: AppColors.sage.withValues(alpha: 0.3),
                            child: const Icon(LucideIcons.image, color: AppColors.forestGreen),
                          ),
                        )
                      : Container(
                          color: AppColors.sage.withValues(alpha: 0.3),
                          child: const Icon(LucideIcons.mapPin, color: AppColors.forestGreen),
                        ),
                ),
                if (place.isHiddenGem)
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.forestGreen.withValues(alpha: 0.92),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppColors.sand, width: 1),
                      ),
                      child: const Text(
                        'Rincón oculto',
                        style: TextStyle(color: AppColors.ivory, fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                if (place.ratingAvg > 0)
                  Positioned(
                    top: 10,
                    right: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.white,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(LucideIcons.star, size: 12, color: AppColors.sand),
                          const SizedBox(width: 4),
                          Text(
                            place.ratingAvg.toStringAsFixed(1),
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      place.district.name.toUpperCase(),
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                            fontSize: 11,
                            letterSpacing: 1.0,
                            color: AppColors.sandDark,
                            fontWeight: FontWeight.w700,
                          ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      place.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      place.description,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontSize: 12.5,
                            color: AppColors.textSecondary,
                          ),
                    ),
                    const Spacer(),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            place.category.name,
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  fontSize: 12,
                                  color: AppColors.textSecondary,
                                ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (place.estimatedPriceText != null)
                          Text(
                            place.estimatedPriceText!,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppColors.forestGreen,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
