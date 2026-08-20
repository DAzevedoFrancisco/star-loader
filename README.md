# Poupe

App de poupança por **tabela dinâmica**, em React Native (Expo) com SQLite. A moeda por omissão é o Metical (`MT`).

## O que faz

- Cria metas independentes (nome, ícone, cor, limite N ≥ 20, multiplicador).
- Gera a tabela de 1 até N e calcula o objectivo com `N × (N + 1) / 2 × multiplicador`.
- Marca casas ao toque, ou deposita um valor e recebe combinações (ex.: 35 → 20 + 15).
- Mostra guardado, restante, percentagem e estimativa de conclusão.
- Alterna entre grade e lista compacta.
- Modo cofre (PIN) para resetar, apagar ou desmarcar.
- Desfalque de emergência: reabre casas equivalentes ao valor retirado.
- Medalhas de consistência e lembretes locais diários ou semanais.

## Como correr

Precisas de Node.js e da app **Expo Go** no telemóvel.

```bash
npm install
npx expo start
```

Abre o QR code com o Expo Go (Android) ou a câmara (iOS).

## Base de dados

Os dados ficam no dispositivo, em `poupe.db`:

- `goals` — metas
- `saved_cells` — casas marcadas
- `transactions` — depósitos e desfalques
- `achievements` — medalhas
- `settings` — frequência dos lembretes
