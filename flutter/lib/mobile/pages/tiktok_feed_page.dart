import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_hbb/mobile/pages/home_page.dart';

class TikTokFeedPage extends StatelessWidget implements PageShape {
  @override
  final title = 'TikTok';

  @override
  final icon = const Icon(Icons.play_circle_outline);

  @override
  final appBarActions = const <Widget>[];

  const TikTokFeedPage({super.key});

  @override
  Widget build(BuildContext context) {
    return AndroidView(
      viewType: 'helpfix/tiktok_shop',
      creationParams: const {'url': 'https://www.tiktok.com/'},
      creationParamsCodec: const StandardMessageCodec(),
      gestureRecognizers: <Factory<OneSequenceGestureRecognizer>>{
        Factory<OneSequenceGestureRecognizer>(() => EagerGestureRecognizer()),
      },
    );
  }
}
