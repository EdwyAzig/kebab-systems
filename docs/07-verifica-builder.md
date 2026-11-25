# Verifica del builder fotografico

Data: 25 novembre 2026. Attività: BLD-001.

Il builder usa `kebab_2.webp` come anteprima base e `kebab_1.webp` quando è selezionato l’extra «Patatine dentro».

## Prove

| Caso | Esito |
| --- | --- |
| Base | Anteprima `kebab_2` |
| Extra patatine dentro | Anteprima `kebab_1` |
| Accompagnamenti | Patatine a parte e bibita restano overlay/chip separati |

## Controlli automatici

- Test anteprima: `kebab_1` / `kebab_2` verificati.
