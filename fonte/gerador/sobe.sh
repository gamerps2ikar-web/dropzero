#!/bin/bash
# monta tudo e manda para o GitHub. uso: gerador/sobe.sh "o que mudou"
set -e; P=/home/user/volei/jogo-tiro; R=/home/user/dropzero; cd $R; git pull -q --ff-only
# domínio próprio: quando ele é ligado nas configurações do GitHub, o GitHub guarda o nome em docs/CNAME. Tem que ficar, senão o endereço cai
rm -f $P/publicar/CNAME; [ ! -f docs/CNAME ] || cp docs/CNAME $P/publicar/CNAME
cd $P; python3 gerador/interface.py; python3 gerador/publicar.py > /dev/null
cd $R; rm -rf docs src modelo fonte; cp -r $P/publicar/{package.json,package-lock.json,wrangler.jsonc,.gitignore,src,modelo,docs} .; mkdir fonte; for d in site mapa interface gerador teste estilos skins; do cp -a $P/$d fonte/; done; rm -rf fonte/skins/dados/p; mkdir -p fonte/sons; cp -a $P/sons/gerador fonte/sons/; find fonte -name __pycache__ -prune -exec rm -rf {} +
$P/gerador/antigas.sh 12 # as versões anteriores continuam no ar
git add -A; printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01HNE8AMsKDh5hya7D3kpe8m\n' "$1" | git commit -q -F -; git push 2>&1 | tail -1
