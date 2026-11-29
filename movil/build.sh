#!/usr/bin/env bash
# Compila la app como web en el build de Cloudflare, que no trae Flutter.
set -euo pipefail

FLUTTER_VERSION=3.50.1
FLUTTER_DIR="$HOME/flutter"

[ -d "$FLUTTER_DIR" ] || git clone --depth 1 --branch "$FLUTTER_VERSION" https://github.com/flutter/flutter.git "$FLUTTER_DIR"
export PATH="$FLUTTER_DIR/bin:$PATH"

flutter pub get
flutter build web --release --dart-define=API_URL=https://fincrew-b4u7.onrender.com
