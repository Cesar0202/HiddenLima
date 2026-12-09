import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/network/api_client.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/auth_provider.dart';
import '../../places/presentation/explore_screen.dart';

final userRoutesProvider = FutureProvider<List<Map<String, dynamic>>>((ref) async {
  final auth = ref.watch(authProvider);
  if (!auth.isAuthenticated || auth.accessToken == null) return [];
  final dio = ref.watch(dioProvider);
  final res = await dio.get(
    '/routes',
    options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
  );
  return (res.data as List).cast<Map<String, dynamic>>();
});

class RoutesScreen extends ConsumerStatefulWidget {
  const RoutesScreen({super.key});

  @override
  ConsumerState<RoutesScreen> createState() => _RoutesScreenState();
}

class _RoutesScreenState extends ConsumerState<RoutesScreen> {
  Future<void> _showCreateRouteDialog() async {
    final nameCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    bool isPublic = false;

    final created = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          title: const Text('Nueva ruta urbana'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Nombre de la ruta',
                  hintText: 'Ej. Tardes en Barranco',
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: descCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Descripción (opcional)',
                  hintText: 'Recorrido a pie por miradores y cafés',
                ),
              ),
              const SizedBox(height: 8),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Ruta pública'),
                value: isPublic,
                onChanged: (v) => setModalState(() => isPublic = v),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancelar'),
            ),
            ElevatedButton(
              onPressed: () async {
                if (nameCtrl.text.trim().length < 2) return;
                final auth = ref.read(authProvider);
                final dio = ref.read(dioProvider);
                await dio.post(
                  '/routes',
                  data: {
                    'name': nameCtrl.text.trim(),
                    'description': descCtrl.text.trim().isEmpty ? null : descCtrl.text.trim(),
                    'is_public': isPublic,
                  },
                  options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
                );
                if (ctx.mounted) Navigator.pop(ctx, true);
              },
              child: const Text('Crear'),
            ),
          ],
        ),
      ),
    );

    if (created == true) {
      ref.invalidate(userRoutesProvider);
    }
  }

  Future<void> _showAddStopSheet(String routeId) async {
    final placesAsync = ref.read(allPlacesProvider(''));
    final places = placesAsync.maybeWhen(data: (p) => p, orElse: () => []);
    if (places.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Carga primero el catálogo en Explorar.')),
        );
      }
      return;
    }

    final selectedPlaceId = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.65,
        maxChildSize: 0.9,
        builder: (_, scrollCtrl) => Column(
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'Elige una parada para tu ruta',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: ListView.separated(
                controller: scrollCtrl,
                itemCount: places.length,
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemBuilder: (_, i) {
                  final p = places[i];
                  return ListTile(
                    title: Text(p.name),
                    subtitle: Text('${p.district.name} · ${p.category.name}'),
                    trailing: const Icon(LucideIcons.plusCircle, color: AppColors.forestGreen),
                    onTap: () => Navigator.pop(ctx, p.id),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );

    if (selectedPlaceId != null) {
      final auth = ref.read(authProvider);
      final dio = ref.read(dioProvider);
      await dio.post(
        '/routes/$routeId/stops',
        data: {'place_id': selectedPlaceId},
        options: Options(headers: {'Authorization': 'Bearer ${auth.accessToken}'}),
      );
      ref.invalidate(userRoutesProvider);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final routesAsync = ref.watch(userRoutesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Rutas')),
      floatingActionButton: auth.isAuthenticated
          ? FloatingActionButton.extended(
              onPressed: _showCreateRouteDialog,
              backgroundColor: AppColors.forestGreen,
              foregroundColor: AppColors.white,
              icon: const Icon(LucideIcons.plus),
              label: const Text('Nueva ruta'),
            )
          : null,
      body: !auth.isAuthenticated
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(LucideIcons.navigation, size: 48, color: AppColors.sand),
                    const SizedBox(height: 12),
                    Text(
                      'Inicia sesión para armar y guardar tus rutas urbanas.',
                      style: Theme.of(context).textTheme.bodyLarge,
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            )
          : routesAsync.when(
              data: (routes) {
                if (routes.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(LucideIcons.navigation, size: 48, color: AppColors.forestGreen),
                          const SizedBox(height: 12),
                          Text(
                            'Aún no tienes rutas creadas.',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Pulsa "Nueva ruta" para armar tu recorrido por Lima Metropolitana.',
                            style: Theme.of(context).textTheme.bodyMedium,
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(userRoutesProvider),
                  child: ListView.separated(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 90),
                    itemCount: routes.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 14),
                    itemBuilder: (context, index) {
                      final r = routes[index];
                      final stops = (r['stops'] as List?) ?? [];
                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      r['name']?.toString() ?? 'Ruta',
                                      style: Theme.of(context).textTheme.titleLarge,
                                    ),
                                  ),
                                  Chip(
                                    label: Text('${stops.length} paradas'),
                                    backgroundColor: AppColors.ivory,
                                  ),
                                ],
                              ),
                              if (r['description'] != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  r['description'].toString(),
                                  style: Theme.of(context).textTheme.bodyMedium,
                                ),
                              ],
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  const Icon(LucideIcons.footprints, size: 15, color: AppColors.forestGreen),
                                  const SizedBox(width: 6),
                                  Text(
                                    '${r['total_distance_km'] ?? 0} km · ~${r['estimated_minutes'] ?? 0} min a pie',
                                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                                  ),
                                ],
                              ),
                              if (stops.isNotEmpty) ...[
                                const SizedBox(height: 12),
                                ...stops.map((s) {
                                  final place = s['place'] as Map<String, dynamic>?;
                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 6),
                                    child: Row(
                                      children: [
                                        CircleAvatar(
                                          radius: 11,
                                          backgroundColor: AppColors.forestGreen,
                                          child: Text(
                                            '${s['stop_order']}',
                                            style: const TextStyle(fontSize: 11, color: AppColors.white),
                                          ),
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Text(
                                            place?['name']?.toString() ?? '',
                                            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
                                          ),
                                        ),
                                      ],
                                    ),
                                  );
                                }),
                              ],
                              const SizedBox(height: 8),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton.icon(
                                  onPressed: () => _showAddStopSheet(r['id'].toString()),
                                  icon: const Icon(LucideIcons.plus, size: 16),
                                  label: const Text('Agregar parada'),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                );
              },
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (err, _) => Center(child: Text('Error cargando rutas: $err')),
            ),
    );
  }
}
