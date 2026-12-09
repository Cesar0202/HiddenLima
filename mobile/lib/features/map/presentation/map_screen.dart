import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/theme/app_theme.dart';
import '../../places/data/places_repository.dart';
import '../../places/domain/place_models.dart';

class MapScreen extends ConsumerStatefulWidget {
  const MapScreen({super.key});

  @override
  ConsumerState<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends ConsumerState<MapScreen> {
  final MapController _mapController = MapController();
  List<PlaceModel> _places = [];
  PlaceModel? _selectedPlace;
  LatLng? _userLocation;
  bool _isLoading = false;
  bool _showList = false;

  static const _limaCenter = LatLng(-12.0950, -77.0300);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _loadVisiblePlaces();
    });
  }

  Future<void> _loadVisiblePlaces() async {
    setState(() => _isLoading = true);
    try {
      final bounds = _mapController.camera.visibleBounds;
      final repo = ref.read(placesRepositoryProvider);
      final res = await repo.searchPlaces();
      // Filter by visible bounds if available
      final visible = res.where((p) {
        return p.latitude >= bounds.south &&
            p.latitude <= bounds.north &&
            p.longitude >= bounds.west &&
            p.longitude <= bounds.east;
      }).toList();
      if (mounted) {
        setState(() {
          _places = visible.isNotEmpty ? visible : res;
        });
      }
    } catch (_) {
      // Keep previous places on transient network error
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _centerOnUser() async {
    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Puedes seguir explorando el mapa sin activar tu ubicación.'),
          ),
        );
      }
      return;
    }

    final pos = await Geolocator.getCurrentPosition();
    final target = LatLng(pos.latitude, pos.longitude);
    if (mounted) {
      setState(() => _userLocation = target);
      _mapController.move(target, 14.5);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          if (_showList)
            SafeArea(
              child: ListView.separated(
                padding: const EdgeInsets.fromLTRB(16, 72, 16, 24),
                itemCount: _places.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final p = _places[index];
                  return ListTile(
                    tileColor: AppColors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                      side: const BorderSide(color: AppColors.border),
                    ),
                    title: Text(p.name, style: Theme.of(context).textTheme.titleMedium),
                    subtitle: Text('${p.district.name} · ${p.category.name}'),
                    trailing: const Icon(LucideIcons.chevronRight),
                    onTap: () => context.push('/places/${p.id}'),
                  );
                },
              ),
            )
          else
            FlutterMap(
              mapController: _mapController,
              options: MapOptions(
                initialCenter: _limaCenter,
                initialZoom: 12.2,
                onMapEvent: (event) {
                  if (event is MapEventMoveEnd) {
                    _loadVisiblePlaces();
                  }
                },
                onTap: (_, __) => setState(() => _selectedPlace = null),
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'pe.hiddenlima.app',
                ),
                MarkerLayer(
                  markers: [
                    if (_userLocation != null)
                      Marker(
                        point: _userLocation!,
                        width: 24,
                        height: 24,
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.blueAccent,
                            shape: BoxShape.circle,
                            border: Border.all(color: AppColors.white, width: 3),
                          ),
                        ),
                      ),
                    ..._places.map((place) {
                      final isSelected = _selectedPlace?.id == place.id;
                      return Marker(
                        point: LatLng(place.latitude, place.longitude),
                        width: isSelected ? 44 : 36,
                        height: isSelected ? 44 : 36,
                        child: GestureDetector(
                          onTap: () => setState(() => _selectedPlace = place),
                          child: Container(
                            decoration: BoxDecoration(
                              color: isSelected ? AppColors.sand : AppColors.forestGreen,
                              shape: BoxShape.circle,
                              border: Border.all(color: AppColors.white, width: 2.5),
                            ),
                            child: const Icon(
                              LucideIcons.mapPin,
                              color: AppColors.white,
                              size: 18,
                            ),
                          ),
                        ),
                      );
                    }),
                  ],
                ),
              ],
            ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  ElevatedButton.icon(
                    onPressed: () => setState(() => _showList = !_showList),
                    icon: Icon(_showList ? LucideIcons.map : LucideIcons.list, size: 18),
                    label: Text(_showList ? 'Ver mapa' : 'Ver lista'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.white,
                      foregroundColor: AppColors.forestGreen,
                      elevation: 2,
                    ),
                  ),
                  if (_isLoading)
                    const CircleAvatar(
                      backgroundColor: AppColors.white,
                      radius: 18,
                      child: SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                ],
              ),
            ),
          ),
          if (!_showList)
            Positioned(
              right: 16,
              bottom: _selectedPlace != null ? 170 : 20,
              child: FloatingActionButton(
                heroTag: 'center_location',
                backgroundColor: AppColors.white,
                foregroundColor: AppColors.forestGreen,
                onPressed: _centerOnUser,
                child: const Icon(LucideIcons.locateFixed),
              ),
            ),
          if (_selectedPlace != null && !_showList)
            Positioned(
              left: 16,
              right: 16,
              bottom: 16,
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              '${_selectedPlace!.district.name} · ${_selectedPlace!.category.name}',
                              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                                    color: AppColors.sand,
                                    fontSize: 12,
                                  ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _selectedPlace!.name,
                              style: Theme.of(context).textTheme.titleLarge,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _selectedPlace!.description,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.bodyMedium,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      IconButton.filled(
                        style: IconButton.styleFrom(backgroundColor: AppColors.forestGreen),
                        onPressed: () => context.push('/places/${_selectedPlace!.id}'),
                        icon: const Icon(LucideIcons.arrowRight, color: AppColors.white),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
