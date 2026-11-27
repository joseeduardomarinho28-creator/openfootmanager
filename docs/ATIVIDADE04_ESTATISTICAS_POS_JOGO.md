# Atividade 04 — Estatísticas completas na tela pós-jogo

Melhoria feita sobre o OpenFoot Manager (branch `develop`, commit base `7d85273`) para a
Atividade 04. Este documento diz **o que foi adicionado**, **como fazer o build** e **como testar**.

> Este código é um exercício acadêmico e **não** foi enviado ao projeto original.

## 1. O que foi adicionado

**Problema.** A tela pós-jogo (`PostMatchScreen.tsx`) contava eventos no próprio frontend e
mostrava só posse de bola, finalizações, faltas e escanteios. O motor (`engine`) já calcula um
`TeamStats` por time (`engine/src/report.rs`), mas esses números não chegavam à interface.

**Solução.**

| Camada | Mudança |
|---|---|
| Motor (`engine`) | `MatchSnapshot` ganha `home_stats` e `away_stats` (`TeamStats`), ambos com `#[serde(default)]`. São preenchidos quando a partida termina (mesma regra de `player_ratings`) e ficam zerados durante a partida, para o snapshot de cada minuto continuar barato. O relatório final é montado uma única vez e alimenta as notas e as estatísticas. |
| Tipos do frontend | Novo `TeamMatchStats` em `src/store/liveMatchTypes.ts`; `MatchSnapshot` ganha `home_stats?` e `away_stats?`. |
| Tela pós-jogo | Novo componente `PostMatchTeamStats` (em `PostMatchHelpers.tsx`) mostra, lado a lado: finalizações, finalizações no alvo, **precisão de passes**, desarmes, interceptações, faltas, escanteios, cartões amarelos e **cartões vermelhos**. Os números vêm do backend. |
| Contagem duplicada | Removida de `PostMatchScreen.tsx` (`countType`, `homeShots`, `awayShots` e a contagem de faltas e escanteios). A única conta feita no frontend é a razão da precisão de passes (`passAccuracyPct`), que é apresentação, não regra de jogo. |
| Traduções | 4 chaves novas em `match.*` nos 12 idiomas: `passAccuracy`, `tackles`, `interceptions`, `redCards`. `shotsOnTarget` e `yellowCards` já existiam. Os termos foram reaproveitados do vocabulário que cada idioma já usa em `teamProfile.*`. `match.interceptions` em francês foi registrado em `INTENTIONAL_SAME.json` (cognato idêntico ao inglês, como `teamProfile.interceptions`). |

A simulação **não foi alterada**: os resultados das partidas são os mesmos de antes.

### Arquivos alterados

```
src-tauri/crates/engine/src/live_match/mod.rs        campos novos em MatchSnapshot
src-tauri/crates/engine/src/live_match/snapshot.rs   preenche as estatísticas ao fim da partida
src-tauri/crates/engine/tests/live_match_tests.rs    2 testes novos
src/store/liveMatchTypes.ts                          tipo TeamMatchStats
src/components/match/types.ts                        reexporta TeamMatchStats
src/components/match/PostMatchHelpers.tsx            passAccuracyPct + PostMatchTeamStats
src/components/match/PostMatchHelpers.test.ts        testes novos (arquivo novo)
src/components/match/PostMatchScreen.tsx             usa PostMatchTeamStats; remove a contagem
src/components/match/PostMatchScreen.test.tsx        2 testes novos
src/i18n/locales/*.json (12)                         4 chaves novas em match.*
src/i18n/INTENTIONAL_SAME.json                       match.interceptions (fr)
```

## 2. Como fazer o build

Pré-requisitos: Rust (o projeto fixa a versão em `rust-toolchain.toml`), Node 22 e as
dependências de sistema do Tauri v2 para o seu sistema operacional (ver `docs/GETTING_STARTED.md`).

```bash
git clone <seu fork> && cd openfootmanager
git checkout feat/post-match-team-stats

npm ci                  # use npm ci, nunca npx biome (ver CLAUDE.md)
npm run build           # tsc + vite build
npm run tauri dev       # abre o jogo de verdade (Vite + Tauri)
```

Para só compilar o backend: `cargo build --manifest-path src-tauri/Cargo.toml`.

## 3. Como testar

### Backend (Rust)

```bash
cargo test --manifest-path src-tauri/Cargo.toml -p engine
cargo test --manifest-path src-tauri/Cargo.toml -p engine --test live_match_tests team_stats
cargo clippy --manifest-path src-tauri/Cargo.toml -p engine --all-targets
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
```

Testes novos em `live_match_tests.rs`:

- `a_finished_snapshot_carries_the_team_stats_of_the_final_report`: ao fim da partida, as
  estatísticas do snapshot são iguais às do relatório final, e a meio da partida vêm zeradas.
- `a_snapshot_saved_without_team_stats_still_loads`: um snapshot sem os campos novos (save
  antigo) ainda carrega, com as estatísticas zeradas.

### Frontend (Vitest)

```bash
npm test                                                    # suíte completa
npm exec --no -- vitest run src/components/match            # só a tela de partida
npm exec --no -- vitest run src/i18n                        # portões de tradução
npm run format:check && npm run lint
```

`npm test` gera antes o arquivo `src/dev/pageHarness/fixture.generated.ts` (via `cargo run
--release ... page_fixture`). Na primeira execução isso compila o `ofm_core` e demora alguns
minutos.

Testes novos:

- `PostMatchHelpers.test.ts`: `passAccuracyPct` (proporção, arredondamento, nenhum passe → `null`).
- `PostMatchScreen.test.tsx`: a tela mostra os números do backend mesmo quando o log de eventos
  somaria outra coisa (prova que não há recontagem) e mostra um traço (`–`) quando um time não
  tentou nenhum passe.

### Verificação manual na interface

1. `npm run tauri dev`, começar uma carreira e jogar uma partida até o fim.
2. Na tela pós-jogo, abrir a aba **Relatório da partida**: o quadro "Estatísticas rápidas" deve
   mostrar as 9 linhas, lado a lado para os dois times.
3. Conferir os números com o relatório do motor (por exemplo, a soma de cartões amarelos e
   vermelhos com os eventos da partida) e trocar o idioma para checar as traduções.

## 4. Resultado das verificações (27/11/2026)

| Verificação | Resultado |
|---|---|
| `cargo test -p engine` | 114 + 83 + demais binários de teste, todos passando (inclui os 2 novos) |
| `cargo clippy -p engine --all-targets` / `cargo fmt --check` | sem avisos / sem diferenças |
| `npm test` (Vitest) | 458 arquivos, 4445 testes, todos passando |
| `tsc --noEmit` / `biome format` | sem erros |
| `npm exec --no -- vitest run src/i18n` | passando |

## 5. Limitações conhecidas

- As estatísticas só são preenchidas quando a partida termina. Durante a partida o snapshot
  continua com estatísticas zeradas; a tela ao vivo não foi alterada.
- Esta entrega foi compilada com o Rust `stable` (1.97) e não com o 1.95.0 fixado em
  `rust-toolchain.toml`, porque o ambiente de desenvolvimento não conseguia baixar essa versão.
  Em um ambiente normal, o `rustup` instala a versão fixada sozinho.
- O crate do app Tauri (`src-tauri/src`) não foi compilado aqui (faltam bibliotecas GTK do sistema); os demais crates do workspace foram checados com `cargo check --all-targets`. A verificação visual no
  app aberto também não foi feita neste ambiente.
- Os textos novos foram escritos a partir do vocabulário já existente no projeto; uma revisão
  por falantes nativos ainda é recomendável.
