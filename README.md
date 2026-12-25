# Barbearia Santos

App de gestão da Barbearia Santos: agenda, caixa, clientes, financeiro e agendamento online.

Versão **100% estática** (React + TypeScript + Vite) para GitHub Pages:

https://walisonws.github.io/barbearia-santos/

## Como rodar

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm test
npm run build
npm run preview
```

Os dados ficam no aparelho (`localStorage`). O app começa zerado: sem clientes, horários ou telefones de exemplo. Em **Configurações** dá para exportar/importar backup JSON ou zerar os dados deste aparelho.

## GitHub Pages

O workflow `.github/workflows/deploy.yml` publica `dist/` a cada push em `main`. No repositório, ative **Settings → Pages → GitHub Actions**.

Rotas usam hash (`#/agenda`, `#/agendar`) para funcionar no GitHub Pages sem 404.

## Instalar no celular

Abra o site no Chrome/Safari e use **Adicionar à Tela de Início**.
