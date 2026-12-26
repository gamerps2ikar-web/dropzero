#!/bin/bash
# devolve para docs/ as pastas v/ e g/ das últimas versões: quem ainda tem a página antiga guardada no celular (até 10 min) continua abrindo o jogo inteiro
cd /home/user/dropzero; for c in $(git log -${1:-12} --format=%h -- docs/index.html); do for d in $(git show $c:docs/index.html | grep -oE '\b[vg]/[0-9a-f]{10}' | sort -u) $(git ls-tree -d --name-only $c docs/s/ | sed 's,^docs/,,'); do [ -d docs/$d ] || git archive $c docs/$d | tar x; done; done; echo "guardadas: $(ls docs/v | wc -l) de código, $(ls docs/g | wc -l) de peso, $(du -sh docs | cut -f1)"
