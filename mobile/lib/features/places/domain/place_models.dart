class CategoryModel {
  final String id;
  final String name;
  final String slug;
  final String iconName;
  final int sortOrder;

  CategoryModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.iconName,
    required this.sortOrder,
  });

  factory CategoryModel.fromJson(Map<String, dynamic> json) {
    return CategoryModel(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      iconName: json['icon_name'] as String? ?? 'map-pin',
      sortOrder: json['sort_order'] as int? ?? 0,
    );
  }
}

class DistrictModel {
  final String id;
  final String name;
  final String slug;
  final double latitude;
  final double longitude;

  DistrictModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.latitude,
    required this.longitude,
  });

  factory DistrictModel.fromJson(Map<String, dynamic> json) {
    return DistrictModel(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
    );
  }
}

class PlaceModel {
  final String id;
  final String name;
  final String slug;
  final String description;
  final String? history;
  final String? address;
  final double latitude;
  final double longitude;
  final int? priceLevel;
  final String? estimatedPriceText;
  final bool isFeatured;
  final bool isHiddenGem;
  final bool isWeekendPick;
  final String verificationStatus;
  final double ratingAvg;
  final int reviewCount;
  final CategoryModel category;
  final DistrictModel district;
  final String? coverImageUrl;
  final double? distanceKm;

  PlaceModel({
    required this.id,
    required this.name,
    required this.slug,
    required this.description,
    this.history,
    this.address,
    required this.latitude,
    required this.longitude,
    this.priceLevel,
    this.estimatedPriceText,
    required this.isFeatured,
    required this.isHiddenGem,
    required this.isWeekendPick,
    required this.verificationStatus,
    required this.ratingAvg,
    required this.reviewCount,
    required this.category,
    required this.district,
    this.coverImageUrl,
    this.distanceKm,
  });

  factory PlaceModel.fromJson(Map<String, dynamic> json) {
    String? resolvedCover = json['cover_image_url'] as String?;
    if (resolvedCover == null && json['images'] is List) {
      final imgs = json['images'] as List;
      if (imgs.isNotEmpty) {
        final cover = imgs.firstWhere(
          (e) => e is Map && e['is_cover'] == true,
          orElse: () => imgs.first,
        );
        if (cover is Map) {
          resolvedCover = cover['url'] as String?;
        }
      }
    }

    return PlaceModel(
      id: json['id'] as String,
      name: json['name'] as String,
      slug: json['slug'] as String,
      description: json['description'] as String,
      history: json['history'] as String?,
      address: json['address'] as String?,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      priceLevel: json['price_level'] as int?,
      estimatedPriceText: json['estimated_price_text'] as String?,
      isFeatured: json['is_featured'] as bool? ?? false,
      isHiddenGem: json['is_hidden_gem'] as bool? ?? false,
      isWeekendPick: json['is_weekend_pick'] as bool? ?? false,
      verificationStatus: json['verification_status'] as String? ?? 'unverified',
      ratingAvg: (json['rating_avg'] as num?)?.toDouble() ?? 0.0,
      reviewCount: json['review_count'] as int? ?? 0,
      category: CategoryModel.fromJson(json['category'] as Map<String, dynamic>),
      district: DistrictModel.fromJson(json['district'] as Map<String, dynamic>),
      coverImageUrl: resolvedCover,
      distanceKm: (json['distance_km'] as num?)?.toDouble(),
    );
  }
}
