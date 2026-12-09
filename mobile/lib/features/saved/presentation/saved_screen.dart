import 'package:cached_network_image/cached_network_image.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/auth_provider.dart';
import '../../places/domain/place_models.dart';

final savedPlacesProvider = FutureProvider<List<PlaceModel>>((ref) async {
  final auth = ref.watch(authProvider);
  if (!auth.isAuthenticated || auth.accessToken == null) return [];
  final dio = ref.watch(dioProvider);
  final res = await dio.get(
    '/favorites',
    options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
  );
  return (res.data as List)
      .map((e) => PlaceModel.fromJson(e as Map<String, dynamic>))
      .toList();
});

class SavedScreen extends ConsumerWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authProvider);
    final savedAsync = ref.watch(savedPlacesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Guardados')),
      body: !auth.isAuthenticated
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(LucideIcons.bookmark, size: 48, color: AppColors.sand),
                    const SizedBox(height: 12),
                    Text(
                      'Inicia sesión para ver tus lugares favoritos.',
                      style: Theme.of(context).textTheme.bodyLarge,
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            )
          : savedAsync.when(
              data: (places) {
                if (places.isEmpty) {
                  return const Center(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(LucideIcons.bookmark, size: 48, color: AppColors.forestGreen),
                          SizedBox(height: 12),
                          Text('Tus favoritos y colecciones aparecerán aquí.'),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(savedPlacesProvider),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(20),
                    itemCount: places.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final place = places[index];
                      return Card(
                        clipBehavior: Clip.antiAlias,
                        child: ListTile(
                          contentPadding: const EdgeInsets.all(10),
                          leading: ClipRRect(
                            borderRadius: BorderRadius.circular(10),
                            child: SizedBox(
                              width: 64,
                              height: 64,
                              child: place.coverImageUrl != null
                                  ? CachedNetworkImage(
                                      imageUrl: place.coverImageUrl!,
                                      fit: BoxFit.cover,
                                      httpHeaders: const {'User-Agent': 'HiddenLimaApp/1.0'},
                                    )
                                  : Container(color: AppColors.ivory),
                            ),
                          ),
                          title: Text(place.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                          subtitle: Text('${place.district.name} · ${place.category.name}'),
                          trailing: IconButton(
                            icon: const Icon(Icons.bookmark, color: AppColors.sand),
                            tooltip: 'Quitar de guardados',
                            onPressed: () async {
                              final dio = ref.read(dioProvider);
                              await dio.delete(
                                '/favorites/${place.id}',
                                options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
                              );
                              ref.invalidate(savedPlacesProvider);
                            },
                          ),
                          onTap: () => context.push('/places/${place.id}'),
                        ),
                      );
                    },
                  ),
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => Center(child: Text('Error cargando guardados: $err')),
            ),
    );
  }
}
