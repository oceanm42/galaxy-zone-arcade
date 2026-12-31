#!/bin/bash
# Serve the whole Galaxy Zone franchise (all four locations) locally.
# Optional. All four locations also run directly from disk.
PORT="${1:-8080}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║   SAL'S GALAXY ZONE — FOUR LOCATIONS     ║"
echo "  ║   http://localhost:$PORT                   ║"
echo "  ╚══════════════════════════════════════════╝"
cd "$(dirname "$0")"
(command -v open >/dev/null && open "http://localhost:$PORT") || (command -v xdg-open >/dev/null && xdg-open "http://localhost:$PORT")
python3 -m http.server "$PORT"
