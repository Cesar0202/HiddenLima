import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

const String _envApiUrl = String.fromEnvironment('API_URL');

String get baseApiUrl {
  if (_envApiUrl.isNotEmpty) return _envApiUrl;
  if (kIsWeb) return 'http://localhost:8000/api/v1';
  if (defaultTargetPlatform == TargetPlatform.android) {
    return 'http://10.0.2.2:8000/api/v1';
  }
  return 'http://localhost:8000/api/v1';
}

String resolveMediaUrl(String url) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  final origin = baseApiUrl.replaceFirst(RegExp(r'/api/v1/?$'), '');
  return url.startsWith('/') ? '$origin$url' : '$origin/$url';
}

final dioProvider = Provider<Dio>((ref) {
  return Dio(
    BaseOptions(
      baseUrl: baseApiUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 30),
      headers: {'Content-Type': 'application/json'},
    ),
  );
});
