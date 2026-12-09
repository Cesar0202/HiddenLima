import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons/lucide_icons.dart';

import '../../../core/theme/app_theme.dart';
import '../../auth/auth_provider.dart';
import '../../routes/presentation/routes_screen.dart';
import '../../saved/presentation/saved_screen.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Perfil')),
      body: auth.isAuthenticated
          ? ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(18),
                    child: Row(
                      children: [
                        const CircleAvatar(
                          radius: 32,
                          backgroundColor: AppColors.forestGreen,
                          child: Icon(LucideIcons.user, color: AppColors.white, size: 28),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                auth.user?['full_name']?.toString() ?? '',
                                style: Theme.of(context).textTheme.headlineMedium,
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '@${auth.user?['username'] ?? ''}',
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                      color: AppColors.sand,
                                      fontWeight: FontWeight.w600,
                                    ),
                              ),
                              if (auth.user?['email'] != null) ...[
                                const SizedBox(height: 4),
                                Text(
                                  auth.user!['email'].toString(),
                                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 13),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: _StatBox(
                        label: 'Guardados',
                        value: ref.watch(savedPlacesProvider).maybeWhen(
                              data: (s) => '${s.length}',
                              orElse: () => '0',
                            ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _StatBox(
                        label: 'Rutas',
                        value: ref.watch(userRoutesProvider).maybeWhen(
                              data: (r) => '${r.length}',
                              orElse: () => '0',
                            ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _StatBox(
                        label: 'Distritos',
                        value: ref.watch(savedPlacesProvider).maybeWhen(
                              data: (s) => '${s.map((p) => p.district.id).toSet().length}',
                              orElse: () => '0',
                            ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                Text('Detalles de la cuenta', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 10),
                Card(
                  child: Column(
                    children: [
                      ListTile(
                        leading: const Icon(LucideIcons.mapPin, color: AppColors.forestGreen),
                        title: const Text('Ciudad base'),
                        subtitle: Text(auth.user?['district_name']?.toString() ?? 'Lima Metropolitana'),
                      ),
                      const Divider(height: 1),
                      ListTile(
                        leading: const Icon(LucideIcons.shieldCheck, color: AppColors.forestGreen),
                        title: const Text('Tipo de cuenta'),
                        subtitle: Text(
                          ((auth.user?['roles'] as List?)?.contains('admin') ?? false)
                              ? 'Administrador'
                              : 'Explorador',
                        ),
                      ),
                      const Divider(height: 1),
                      ListTile(
                        leading: const Icon(LucideIcons.navigation, color: AppColors.forestGreen),
                        title: const Text('Rutas creadas'),
                        subtitle: Text(
                          ref.watch(userRoutesProvider).maybeWhen(
                                data: (r) => '${r.length} recorridos armados',
                                orElse: () => '0 recorridos armados',
                              ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                Center(
                  child: TextButton.icon(
                    onPressed: () => ref.read(authProvider.notifier).logout(),
                    icon: const Icon(LucideIcons.logOut, size: 18),
                    label: const Text(
                      'Cerrar sesión',
                      style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                    ),
                    style: TextButton.styleFrom(
                      foregroundColor: AppColors.error,
                      backgroundColor: AppColors.error.withValues(alpha: 0.08),
                      padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ),
              ],
            )
          : Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Bienvenido a HiddenLima', style: Theme.of(context).textTheme.headlineMedium),
                  const SizedBox(height: 8),
                  Text('Inicia sesión para guardar lugares, crear rutas y compartir reseñas.',
                      style: Theme.of(context).textTheme.bodyMedium),
                  const SizedBox(height: 24),
                  TextField(
                    controller: _emailCtrl,
                    decoration: const InputDecoration(labelText: 'Correo electrónico', border: OutlineInputBorder()),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _passCtrl,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: 'Contraseña', border: OutlineInputBorder()),
                  ),
                  if (auth.error != null) ...[
                    const SizedBox(height: 12),
                    Text(auth.error!, style: const TextStyle(color: AppColors.error)),
                  ],
                  const SizedBox(height: 20),
                  FilledButton(
                    style: FilledButton.styleFrom(backgroundColor: AppColors.forestGreen),
                    onPressed: auth.isLoading
                        ? null
                        : () => ref.read(authProvider.notifier).login(_emailCtrl.text.trim(), _passCtrl.text),
                    child: auth.isLoading
                        ? const SizedBox(height: 18, width: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Text('Iniciar sesión'),
                  ),
                ],
              ),
            ),
    );
  }
}

class _StatBox extends StatelessWidget {
  final String label;
  final String value;

  const _StatBox({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 10),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: const TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w700,
              color: AppColors.forestGreen,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 12),
          ),
        ],
      ),
    );
  }
}
