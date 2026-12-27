import 'package:flutter/material.dart';
import 'package:flutter_hbb/mobile/pages/home_page.dart';
import 'package:url_launcher/url_launcher.dart';

class SwiftShopPage extends StatefulWidget implements PageShape {
  @override
  final title = 'TikTok Shop';

  @override
  final icon = const Icon(Icons.shopping_bag_outlined);

  @override
  final appBarActions = <Widget>[];

  SwiftShopPage({Key? key}) : super(key: key);

  static Future<void> openShop(BuildContext context) async {
    final opened = await launchUrl(
      Uri.parse('https://tiktok-shops.vercel.app/'),
      mode: LaunchMode.inAppWebView,
    );
    if (!opened && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open TikTok Shop')),
      );
    }
  }

  @override
  State<SwiftShopPage> createState() => _SwiftShopPageState();
}

class _SwiftShopPageState extends State<SwiftShopPage> {
  @override
  Widget build(BuildContext context) {
    return Center(
      child: ElevatedButton.icon(
        onPressed: () => SwiftShopPage.openShop(context),
        icon: const Icon(Icons.shopping_bag_outlined),
        label: const Text('Open TikTok Shop'),
      ),
    );
  }
}
