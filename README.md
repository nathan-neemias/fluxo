# Fluxo

O caixa dos próximos 90 dias, dia a dia, e o que uma régua de cobrança faz com ele quando os clientes atrasam.

Projeto autoral de [Nathan Neemias](https://github.com/nathan-neemias) para mostrar como penso produto. **Todos os dados são fictícios.**

Veja rodando, como vídeo e em tela cheia, em [nathanneemias.netlify.app](https://nathanneemias.netlify.app/#sistemas).

![Fluxo simulando 28% de atraso](docs/tela.png)

## O que funciona

- **Projeção diária** (`src/fluxo/data.ts`, função `projetar`): faturas abertas, contratos mensais de abril e maio e despesas fixas (folha, aluguel, impostos, fornecedores toda sexta) formam o saldo de cada um dos 90 dias.
- **Simulação de atraso**: arraste a porcentagem de clientes que pagam atrasado e o gráfico, o menor saldo e as entradas mudam na hora. A área fica vermelha quando o caixa fica negativo.
- **Régua de cobrança**: etapas do lembrete 3 dias antes ao protesto em 30 dias, cada uma ligável. A recuperação estimada é `1 − Π(1 − eficácia)` das etapas ligadas e volta para a projeção.
- **Mensagens com variáveis** (`{{cliente}}`, `{{valor}}`, `{{vencimento}}`, `{{link}}`) e prévia de como o cliente recebe no WhatsApp ou por e-mail. Dá para adicionar etapas.
- **Contas a receber** com situação, chance de pagar por cliente e cobrança em lote.
- **Modo tour** com cursor e legendas (`?tour` na URL).

## Rodar

```bash
npm install
npm run dev
```

## Stack

React 19, TypeScript, SVG desenhado à mão para o gráfico (com transição da curva por CSS) e CSS puro.
