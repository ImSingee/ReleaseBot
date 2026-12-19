#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .ai
curl -fL 'https://mantine.dev/llms.txt' -o .ai/mantine.md
curl -fL 'https://context7.com/websites/tanstack_start/llms.txt?tokens=1000000' -o .ai/tanstack-start.md
curl -fL 'https://context7.com/websites/tanstack_router/llms.txt?tokens=1000000' -o .ai/tanstack-router.md
curl -fL 'https://docs.restate.dev/develop/ts/overview.md' -o .ai/restate.md
