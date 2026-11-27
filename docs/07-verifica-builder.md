# Verifica del builder fotografico

Data: 26 novembre 2026. Attività: BLD-001.

L’arrotolato usa `kebab_2.webp` come anteprima base e `kebab_1.webp` quando è selezionato l’extra «Patatine dentro». Il panino usa `sandwich_2.webp` e `sandwich_1.webp` con la stessa regola.

## Prove

| Caso | Esito |
| --- | --- |
| Arrotolato base | Anteprima `kebab_2` |
| Arrotolato con patatine dentro | Anteprima `kebab_1` |
| Panino base | Anteprima `sandwich_2` |
| Panino con patatine dentro | Anteprima `sandwich_1` |
| Accompagnamenti | Patatine a parte e bibita restano overlay/chip separati |

## Controlli automatici

- Test anteprima: `kebab_1` / `kebab_2` e `sandwich_1` / `sandwich_2` verificati con `tests/kebab-combinations.test.mts`.
- Le due foto del panino rispondono da `/food/sandwich_2.webp` e `/food/sandwich_1.webp`. Il clic nel configuratore non è stato ripetuto in questa prova.
