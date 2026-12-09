import 'package:cached_network_image/cached_network_image.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/auth_provider.dart';
import '../../saved/presentation/saved_screen.dart';
import '../data/places_repository.dart';

final placeReviewsProvider = FutureProvider.family<List<Map<String, dynamic>>, String>((ref, placeId) async {
  final res = await ref.watch(dioProvider).get('/places/$placeId/reviews');
  return (res.data as List).cast<Map<String, dynamic>>();
});

class PlaceDetailScreen extends ConsumerStatefulWidget {
  final String placeId;

  const PlaceDetailScreen({super.key, required this.placeId});

  @override
  ConsumerState<PlaceDetailScreen> createState() => _PlaceDetailScreenState();
}

class _PlaceDetailScreenState extends ConsumerState<PlaceDetailScreen> {
  int _selectedRating = 5;
  final _commentCtrl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _commentCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitReview() async {
    final auth = ref.read(authProvider);
    if (!auth.isAuthenticated) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Inicia sesión en Perfil para dejar una reseña.')),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      await ref.read(dioProvider).post(
            '/places/${widget.placeId}/reviews',
            data: {'rating': _selectedRating, 'comment': _commentCtrl.text.trim()},
            options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
          );
      _commentCtrl.clear();
      ref.invalidate(placeReviewsProvider(widget.placeId));
      ref.invalidate(placeDetailProvider(widget.placeId));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('¡Reseña publicada!')),
        );
      }
    } on DioException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.response?.data?['error']?['message']?.toString() ?? 'Error al publicar')),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final placeAsync = ref.watch(placeDetailProvider(widget.placeId));
    final reviewsAsync = ref.watch(placeReviewsProvider(widget.placeId));

    return Scaffold(
      body: placeAsync.when(
        data: (place) => CustomScrollView(
          slivers: [
            SliverAppBar(
              expandedHeight: 280,
              pinned: true,
              backgroundColor: AppColors.forestGreen,
              foregroundColor: AppColors.white,
              leading: Padding(
                padding: const EdgeInsets.all(8.0),
                child: CircleAvatar(
                  backgroundColor: AppColors.ivory.withValues(alpha: 0.9),
                  child: IconButton(
                    icon: const Icon(LucideIcons.arrowLeft, color: AppColors.charcoal, size: 20),
                    onPressed: () => Navigator.of(context).maybePop(),
                    tooltip: 'Volver',
                  ),
                ),
              ),
              actions: [
                Padding(
                  padding: const EdgeInsets.only(top: 8, bottom: 8, right: 4),
                  child: CircleAvatar(
                    backgroundColor: AppColors.ivory.withValues(alpha: 0.9),
                    child: IconButton(
                      icon: const Icon(LucideIcons.flag, color: AppColors.charcoal, size: 18),
                      tooltip: 'Reportar lugar',
                      onPressed: () => _showReportDialog(context, ref, 'place', place.id),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(8.0),
                  child: CircleAvatar(
                    backgroundColor: AppColors.ivory.withValues(alpha: 0.9),
                    child: Consumer(
                      builder: (context, ref, _) {
                        final savedList = ref.watch(savedPlacesProvider).maybeWhen(
                              data: (list) => list,
                              orElse: () => [],
                            );
                        final isSaved = savedList.any((p) => p.id == place.id);
                        return IconButton(
                          icon: Icon(
                            isSaved ? Icons.bookmark : Icons.bookmark_border,
                            color: isSaved ? AppColors.sand : AppColors.forestGreen,
                            size: 22,
                          ),
                          tooltip: isSaved ? 'Quitar de guardados' : 'Guardar lugar',
                          onPressed: () async {
                            final auth = ref.read(authProvider);
                            if (!auth.isAuthenticated) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Inicia sesión para guardar lugares.')),
                              );
                              return;
                            }
                            try {
                              final dio = ref.read(dioProvider);
                              final opts = Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'});
                              if (isSaved) {
                                await dio.delete('/favorites/${place.id}', options: opts);
                              } else {
                                await dio.post('/favorites/${place.id}', options: opts);
                              }
                              ref.invalidate(savedPlacesProvider);
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      isSaved
                                          ? 'Quitado de tus guardados.'
                                          : '¡Lugar guardado en tus favoritos!',
                                    ),
                                  ),
                                );
                              }
                            } catch (e) {
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('No se pudo actualizar favoritos.')),
                                );
                              }
                            }
                          },
                        );
                      },
                    ),
                  ),
                ),
              ],
              flexibleSpace: FlexibleSpaceBar(
                background: place.coverImageUrl != null
                    ? CachedNetworkImage(
                        imageUrl: resolveMediaUrl(place.coverImageUrl!),
                        fit: BoxFit.cover,
                        filterQuality: FilterQuality.high,
                        httpHeaders: const {'User-Agent': 'HiddenLimaApp/1.0'},
                        placeholder: (_, __) => Container(color: AppColors.ivory),
                        errorWidget: (_, __, ___) => Container(
                          color: AppColors.forestGreen,
                          child: const Center(
                            child: Icon(LucideIcons.image, color: AppColors.ivory, size: 40),
                          ),
                        ),
                      )
                    : Container(color: AppColors.forestGreen),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        Chip(
                          label: Text(place.category.name),
                          backgroundColor: AppColors.forestGreen.withValues(alpha: 0.1),
                        ),
                        Chip(
                          label: Text(place.district.name),
                          backgroundColor: AppColors.sand.withValues(alpha: 0.2),
                        ),
                        if (place.isHiddenGem)
                          const Chip(
                            label: Text('Rincón oculto'),
                            backgroundColor: AppColors.forestGreen,
                            labelStyle: TextStyle(color: AppColors.white),
                          ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(place.name, style: Theme.of(context).textTheme.displayLarge),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(LucideIcons.star, size: 16, color: AppColors.sand),
                        const SizedBox(width: 6),
                        Text(
                          '${place.ratingAvg.toStringAsFixed(1)} (${place.reviewCount} reseñas)',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                      ],
                    ),
                    if (place.address != null) ...[
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          const Icon(LucideIcons.mapPin, size: 16, color: AppColors.forestGreen),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(place.address!, style: Theme.of(context).textTheme.bodyMedium),
                          ),
                        ],
                      ),
                    ],
                    const SizedBox(height: 20),
                    Text(place.description, style: Theme.of(context).textTheme.bodyLarge),
                    if (place.history != null) ...[
                      const SizedBox(height: 24),
                      Text('Historia', style: Theme.of(context).textTheme.headlineMedium),
                      const SizedBox(height: 8),
                      Text(place.history!, style: Theme.of(context).textTheme.bodyLarge),
                    ],
                    if (place.estimatedPriceText != null) ...[
                      const SizedBox(height: 20),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppColors.white,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Row(
                          children: [
                            const Icon(LucideIcons.ticket, color: AppColors.forestGreen),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                'Precio estimado: ${place.estimatedPriceText}',
                                style: Theme.of(context).textTheme.titleMedium,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 28),
                    Text('Calificaciones y comentarios', style: Theme.of(context).textTheme.headlineMedium),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: AppColors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: AppColors.border),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: List.generate(5, (i) {
                              final star = i + 1;
                              return IconButton(
                                icon: Icon(
                                  LucideIcons.star,
                                  color: star <= _selectedRating ? AppColors.sand : AppColors.border,
                                ),
                                onPressed: () => setState(() => _selectedRating = star),
                              );
                            }),
                          ),
                          TextField(
                            controller: _commentCtrl,
                            maxLines: 2,
                            decoration: const InputDecoration(
                              hintText: 'Comparte tu experiencia en este lugar...',
                              border: OutlineInputBorder(),
                            ),
                          ),
                          const SizedBox(height: 10),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton(
                              style: FilledButton.styleFrom(backgroundColor: AppColors.forestGreen),
                              onPressed: _submitting ? null : _submitReview,
                              child: Text(_submitting ? 'Publicando...' : 'Publicar reseña'),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    reviewsAsync.when(
                      data: (reviews) {
                        if (reviews.isEmpty) {
                          return const Text('Aún no hay reseñas. ¡Sé el primero en opinar!');
                        }
                        return Column(
                          children: reviews.map((r) {
                            return Container(
                              margin: const EdgeInsets.only(bottom: 12),
                              padding: const EdgeInsets.all(14),
                              decoration: BoxDecoration(
                                color: AppColors.white,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: AppColors.border),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          '@${r['username']}',
                                          style: Theme.of(context).textTheme.titleMedium,
                                        ),
                                      ),
                                      Icon(LucideIcons.star, size: 14, color: AppColors.sand),
                                      const SizedBox(width: 4),
                                      Text('${r['rating']}/5'),
                                    ],
                                  ),
                                  if (r['comment'] != null && r['comment'].toString().isNotEmpty) ...[
                                    const SizedBox(height: 6),
                                    Text(r['comment'].toString()),
                                  ],
                                ],
                              ),
                            );
                          }).toList(),
                        );
                      },
                      loading: () => const Center(child: CircularProgressIndicator()),
                      error: (_, __) => const SizedBox.shrink(),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(child: Text('Error: $err')),
      ),
    );
  }

  Future<void> _showReportDialog(
    BuildContext context,
    WidgetRef ref,
    String targetType,
    String targetId,
  ) async {
    final controller = TextEditingController();
    final reason = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Reportar contenido'),
        content: TextField(
          controller: controller,
          maxLines: 3,
          decoration: const InputDecoration(
            hintText: 'Describe el motivo del reporte...',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            onPressed: () {
              final text = controller.text.trim();
              if (text.isNotEmpty) Navigator.pop(ctx, text);
            },
            child: const Text('Enviar'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (reason == null || reason.isEmpty) return;
    try {
      await ref.read(dioProvider).post(
        '/reports',
        data: {
          'target_type': targetType,
          'target_id': targetId,
          'reason': reason,
        },
      );
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Reporte enviado. Gracias por avisarnos.')),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('No se pudo enviar el reporte. Inicia sesión primero.')),
        );
      }
    }
  }
}
