# Pomodoro 🍅

[![CI](https://github.com/Godoy94/pomodoro-timer/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/pomodoro-timer/actions/workflows/ci.yml)

Timer de foco no estilo Pomodoro, feito **duas vezes**: uma em **Angular** e outra em **React**, com as mesmas funcionalidades e o mesmo visual. Eu uso a técnica para estudar, então quis um timer do meu jeito e aproveitei para praticar lógica de tempo testável.

## O que o app faz

- Três ciclos: **foco**, **pausa curta** e **pausa longa**, com a pausa longa a cada N focos.
- Iniciar, pausar, continuar, reiniciar e pular para o próximo ciclo.
- Durações configuráveis, com validação (por exemplo, o foco aceita de 1 a 90 minutos). As configurações ficam salvas no navegador.
- Opção de começar o próximo ciclo sozinho.
- Ao terminar um ciclo: mensagem na tela, bipe opcional (gerado com Web Audio, sem arquivo de som) e notificação do navegador, se você permitir.
- Histórico das sessões e contagem do dia (pomodoros e minutos de foco), salvos no `localStorage`.
- O tempo aparece também no título da aba, para acompanhar de outra janela.
- A cor de fundo muda conforme o ciclo, e os botões têm `aria-pressed`, foco visível e o tempo fica num elemento `role="timer"`.

## Como o timer funciona

Toda a lógica fica em funções puras (`pomodoro.ts`), sem depender de Angular nem de React. O estado guarda **o horário em que o ciclo termina** e cada tick só calcula quanto falta. Assim o tempo não atrasa quando o navegador segura o `setInterval` numa aba em segundo plano.

Como as funções recebem o "agora" por parâmetro, dá para testar um foco inteiro de 25 minutos sem esperar nada. Nos testes de tela uso os timers falsos do Vitest (`vi.useFakeTimers` e `vi.advanceTimersByTime`).

## Tecnologias

| Pasta | Stack |
| --- | --- |
| [`angular/`](angular) | Angular 22 (standalone components, signals, `computed`, `effect`), store com signals, Tailwind CSS 4, testes com Vitest |
| [`react/`](react) | React 19, Vite, TypeScript, hook próprio (`usePomodoro`), Tailwind CSS 4, testes com Vitest e React Testing Library, lint com oxlint |

## Como rodar

Precisa do [Node.js](https://nodejs.org/) 22 ou 24 (o CI usa o 24).

### Angular

```bash
cd angular
npm install
npm start        # http://localhost:4200
npm test         # roda os testes uma vez
npm run build    # gera dist/angular/browser
```

### React

```bash
cd react
npm install
npm run dev      # http://localhost:5173
npm test
npm run lint
npm run build    # gera dist/
```

## Estrutura

```
pomodoro-timer/
├── angular/src/app/
│   ├── app.ts / app.html          # tela principal
│   ├── components/                # timer-dial, history-panel, settings-form, notification-button
│   └── pomodoro/
│       ├── pomodoro.ts            # regras do timer (funções puras)
│       ├── storage.ts             # leitura e gravação no localStorage
│       ├── alerts.ts              # bipe e notificação
│       └── pomodoro.store.ts      # estado com signals e o setInterval
├── react/src/
│   ├── App.tsx
│   ├── hooks/usePomodoro.ts       # estado e setInterval
│   ├── components/
│   └── lib/                       # mesmos pomodoro.ts, storage.ts e alerts.ts
└── .github/workflows/ci.yml
```

## Testes

- **Regras** (iguais nas duas versões): formatação do tempo, sequência dos ciclos, pausar e continuar, fim do ciclo com e sem início automático, pausa longa, pular, aplicar configurações, validação, contagem do dia e leitura segura do `localStorage` (JSON quebrado, campos inválidos, storage cheio).
- **Telas**: os mesmos cenários nas duas versões, com timers falsos: contar e pausar, reiniciar, terminar um foco (histórico, som e notificação), trocar de modo, chegar na pausa longa, validar e salvar configurações, início automático sem som e histórico salvo.

## Licença

[MIT](LICENSE) © Gustavo Godoy Domingues
