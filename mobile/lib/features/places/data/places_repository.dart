import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../domain/place_models.dart';

class PlacesRepository {
  final Dio _dio;

  PlacesRepository(this._dio);

  Future<List<CategoryModel>> getCategories() async {
    final res = await _dio.get('/categories');
    return (res.data as List)
        .map((e) => CategoryModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<DistrictModel>> getDistricts() async {
    final res = await _dio.get('/districts');
    return (res.data as List)
        .map((e) => DistrictModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<PlaceModel>> getFeaturedPlaces() async {
    final res = await _dio.get('/places/featured');
    return (res.data as List)
        .map((e) => PlaceModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<PlaceModel>> searchPlaces({
    String? q,
    String? categoryId,
    String? districtId,
    bool? isHiddenGem,
    bool? isWeekendPick,
  }) async {
    final res = await _dio.get(
      '/places',
      queryParameters: {
        if (q != null && q.isNotEmpty) 'q': q,
        if (categoryId != null) 'category_id': categoryId,
        if (districtId != null) 'district_id': districtId,
        if (isHiddenGem != null) 'is_hidden_gem': isHiddenGem,
        if (isWeekendPick != null) 'is_weekend_pick': isWeekendPick,
      },
    );
    final items = res.data['items'] as List;
    return items
        .map((e) => PlaceModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<PlaceModel> getPlaceDetail(String placeId) async {
    final res = await _dio.get('/places/$placeId');
    return PlaceModel.fromJson(res.data as Map<String, dynamic>);
  }
}

final placesRepositoryProvider = Provider<PlacesRepository>((ref) {
  return PlacesRepository(ref.watch(dioProvider));
});

final categoriesProvider = FutureProvider<List<CategoryModel>>((ref) {
  return ref.watch(placesRepositoryProvider).getCategories();
});

final districtsProvider = FutureProvider<List<DistrictModel>>((ref) {
  return ref.watch(placesRepositoryProvider).getDistricts();
});

final featuredPlacesProvider = FutureProvider<List<PlaceModel>>((ref) {
  return ref.watch(placesRepositoryProvider).getFeaturedPlaces();
});

final placeDetailProvider = FutureProvider.family<PlaceModel, String>((ref, id) {
  return ref.watch(placesRepositoryProvider).getPlaceDetail(id);
});
