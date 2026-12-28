Os sons saem de `python3 -I faz.py <pasta>/mp3` (precisa de numpy, scipy e ffmpeg).
As gravações são CC0 (uso livre, sem precisar de crédito): Kenney, OpenGameArt e Freesound, pelo pacote npm `game-sound-effects`, e Wyzowl, pelo `@fastmotion/sfx`.
Baixe os dois com `npm pack`, abra em `../gse` e `../fsfx` ao lado desta pasta, e rode.

- `escolhidos.txt`: os que estão no jogo (número e letra da página).
- `jogo.py <pasta>/mp3 interface/dados/sons.mp3 interface/js/sonsdados.js`: junta os escolhidos num arquivo só para o jogo.
- `novas.py` e `faznovas.py`: segunda leva (E a I) dos 18 em que nenhum serviu.

## Armas de verdade, passos por chão e danos (`reais.py`)

Os tiros, a recarga, os passos e os danos que estão no jogo saem daqui. O que `reais.py` não faz (botões, avião, gelo...) continua o de `jogo.py`.

- `python3 reais.py <sidekick-sounds> <freefirearmssfxlibrary> interface/dados/sons.mp3 interface/js/sonsdados.js [pasta para ouvir]`, depois de `jogo.py`. Também precisa de `../gse` e `../fsfx`.
- As gravações de armas são da Free Firearm Sound Library, CC0 (uso livre, sem precisar de crédito): Ben Jaszczak, Brian Nelson, Kevin Heras e Matthew Nanney. As duas pastas são repositórios do GitHub com essa biblioteca: `blkpanfa/sidekick-sounds` (um tiro por arquivo) e `buddingmonkey/freefirearmssfxlibrary` (faixas inteiras).
- `volumes.json`: o volume que cada som tinha antes; os novos entram iguais.
- Som com variação termina em número (`ak0`, `ak1`...), e `sons.js` nunca toca o mesmo duas vezes seguidas. `longe...` é o tiro ouvido de longe.
- Passos: `rua`, `grama`, `madeira`, `areia`, `metal`, `agua` (com `anda` na frente, andando devagar). Quem decide o chão é `pisa`, em `lobby.js`, pelo material de cada sólido do mapa.
- Sem som de respiração nem de gemido, de propósito.
- Teste: `node teste/sonsjogo.cjs <pasta> piso` (e `treino`, `br`, `volume`).
