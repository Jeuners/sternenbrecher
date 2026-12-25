#!/bin/bash
# Stellt das Spiel auf https://dev.dillenberg.net/starbreaker/ (öffentlich, nur mit OK des Users).
# Ein Deploy ersetzt den GANZEN Stand von dev, darum führt genau ein Skript alle Demos zusammen.
# Danach prüfen: alle URLs aus https://dev.dillenberg.net/__deploys.json müssen 200 liefern.
set -euo pipefail
exec "$HOME/projects/hgod-sand/deploy-dev.sh"
