# Minty — Frontend

Interface do Minty, uma aplicação de controle financeiro pessoal e transferências entre contas. Os textos da interface estão em inglês.

## Estado atual

O frontend está em desenvolvimento e funciona como um protótipo navegável:

- Página pública com apresentação do produto, menu responsivo e animações de entrada ao rolar.
- Telas de login e cadastro em `/login` e `/register`, com validação inline e autenticação simulada.
- Dashboard com sidebar no desktop, barra de abas no mobile e páginas carregadas sob demanda.
- Visual sendo redefinido com a skill **Apple Design** (veja [Design visual](#design-visual-apple-design)).
- Dados demonstrativos de contas e transações.
- Tema compartilhado entre PrimeNG e Tailwind.

O frontend está integrado à API local (veja [Integração com a API](#integração-com-a-api)): login, cadastro, contas, depósitos, saques, transferências, extrato, categorias e perfil usam dados reais do Postgres. O dashboard é protegido por guard e redireciona para `/login` quem não está logado. Em `ng serve`, a tela de login mostra atalhos para os usuários de teste (Gustavo, Lucas e Matheus).

## Tecnologias

Versões declaradas em `package.json`:

| Tecnologia | Versão |
| --- | --- |
| Angular | 22.1 |
| PrimeNG | 22.1 |
| PrimeIcons para Angular | 8 |
| PrimeUIX Themes | 3 |
| Tailwind CSS | 4.3 |
| TypeScript | 6 |
| Vitest | 4 |

Os componentes utilizam a abordagem standalone, com estilos em Tailwind e SCSS.

## Design visual (Apple Design)

O visual da aplicação está sendo redefinido com a skill [apple-design](https://github.com/emilkowalski/skills), que traduz para a web os princípios de interface das palestras de design da Apple (WWDC). As telas já redesenhadas seguem estas regras:

- **Resposta imediata:** botões e links reagem no pointer-down (`:active` com `scale`), sem esperar o clique terminar.
- **Materiais translúcidos:** header, sidebar, barra de abas e painéis usam `backdrop-filter` para que o conteúdo role por baixo, em vez de barras opacas.
- **Tipografia por tamanho:** títulos grandes com tracking negativo e leading curto; textos pequenos com espaçamento neutro.
- **Padrões familiares:** sidebar no estilo macOS no desktop, barra de abas e painel inferior no estilo iOS no mobile, listas agrupadas com separadores finos.
- **Movimento com propósito:** entradas e saídas pelo mesmo caminho, curvas suaves e sem animações em loop desnecessárias.
- **Acessibilidade:** `prefers-reduced-motion`, `prefers-reduced-transparency` e `prefers-contrast` têm alternativas mais simples.

Já redesenhados: página pública (exceto a seção de abertura, mantida no visual original), login, cadastro e todo o dashboard (estrutura, Overview, contas, extrato, transferência, categorias, arquivados e perfil). Os estilos compartilhados das páginas do dashboard ficam em [dashboard-ui.scss](src/app/layout/dashboard-layout/pages/dashboard-ui.scss).

Para usar a mesma skill no Claude Code, rode na raiz do repositório:

```bash
npx skills add https://github.com/emilkowalski/skills --skill apple-design
```

## Executar localmente

A partir da raiz do repositório:

```bash
cd frontend
nvm install
nvm use
npm ci
npm start
```

O arquivo `.nvmrc` fixa o Node.js em `v24.18.0`; o `package.json` declara npm `11.6.2`. Caso não use nvm, utilize a versão de Node indicada nesse arquivo.

O backend precisa estar rodando em `localhost:8000` (veja o [README geral](../README.md#-como-executar-o-projeto-localmente)). O `ng serve` encaminha `/api/*` para ele via [proxy.conf.json](proxy.conf.json), então não há configuração de CORS.

Para popular o banco local com os usuários de teste, rode na raiz do repositório (com o Postgres e a API no ar):

```bash
node scripts/seed-dev.mjs
```

O script **apaga os dados locais** e recria tudo pela API: Gustavo, Lucas e Matheus, cada um com contas, categorias, depósitos, saques e transferências (inclusive entre eles), além de uma conta e uma categoria desativadas. As senhas de teste ficam em [dev-users.json](src/app/core/auth/dev-users.json).

Acesse [localhost:4200/login](http://localhost:4200/login) e use um dos atalhos de teste.

## Comandos

Execute dentro de `frontend/`:

| Comando | Finalidade |
| --- | --- |
| `npm start` | Servidor de desenvolvimento com recarregamento automático |
| `npm run build` | Build de produção, com otimizações e limites de tamanho |
| `npm run build -- --configuration development` | Build de desenvolvimento |
| `npm run watch` | Recompilação contínua em desenvolvimento |
| `npm test` | Executar o runner de testes unitários |
| `npm test -- --watch=false` | Executar testes sem modo de observação |
| `npm run ng -- generate component caminho/nome` | Gerar um componente |

A saída padrão do build fica em `dist/frontend/browser/`. Os testes usam o builder `@angular/build:unit-test`, com Vitest. Não há um target de testes end-to-end configurado.

A fonte Inter é carregada do Google Fonts. O build de produção pode precisar de acesso à rede para incorporar essa fonte; o build de desenvolvimento não faz essa otimização.

## Rotas

Definidas em [app.routes.ts](src/app/app.routes.ts).

| Rota | Página |
| --- | --- |
| `/` | Página pública |
| `/login` | Login |
| `/register` | Cadastro |
| `/auth-login` | Redireciona para `/login` |
| `/logout` | Encerra a sessão e volta ao login |
| `/dashboard` | Visão geral |
| `/dashboard/accounts` | Contas |
| `/dashboard/accounts/new` | Nova conta |
| `/dashboard/accounts/:accountId` | Detalhes da conta |
| `/dashboard/accounts/:accountId/transactions` | Extrato |
| `/dashboard/transfer` | Transferência |
| `/dashboard/categories` | Categorias |
| `/dashboard/archived` | Itens arquivados |
| `/dashboard/profile` | Perfil |
| Demais caminhos | Página não encontrada |

As páginas de `/dashboard` são rotas filhas do `DashboardLayout` e exigem login (`authGuard`). O menu e o cabeçalho permanecem montados, enquanto o `router-outlet` exibe a página selecionada. `/login` e `/register` usam o `guestGuard`, que manda para o dashboard quem já está logado.

Exemplo com uma conta demonstrativa: `/dashboard/accounts/acc-carteira`.

## Organização

```text
frontend/
├── public/img/                       # Logo e imagens da marca
├── src/
│   ├── app/
│   │   ├── app.config.ts             # Providers e configuração PrimeNG
│   │   ├── app.routes.ts             # Rotas públicas e dashboard
│   │   ├── mypreset.ts               # Paleta e tokens do tema Aura
│   │   ├── core/
│   │   │   ├── api/                  # Tipos da API, sessão e interceptor (token + refresh)
│   │   │   ├── auth/                 # AuthService, guards e usuários de teste
│   │   │   └── data/                 # FinanceService (contas, categorias, transações) e formatação
│   │   ├── shared/ui/sheet.ts        # Painel modal (bottom sheet no mobile)
│   │   └── layout/
│   │       ├── public-layout/
│   │       │   ├── Components/       # Header, hero e footer
│   │       │   └── components-reveal.ts
│   │       ├── auth-layout/
│   │       │   └── components/       # Login, cadastro e estilos compartilhados
│   │       ├── dashboard-layout/
│   │       │   ├── components/       # Sidebar, barra de abas e painel "More"
│   │       │   └── pages/
│   │       │       ├── account/      # Contas, criação, detalhes e extrato
│   │       │       ├── dashboard-home.ts
│   │       │       ├── transfer.ts
│   │       │       ├── categories.ts
│   │       │       ├── archived.ts
│   │       │       └── profile.ts
│   │       └── no-page/
│   ├── styles.scss                  # Fonte e estilos globais
│   └── theme.css                    # Integração Tailwind/PrimeNG e camadas CSS
├── angular.json
└── package.json
```

A pasta `Components` do layout público usa inicial maiúscula. Preserve essa capitalização nos imports.

## Cores e tema

O [MyPreset](src/app/mypreset.ts) estende Aura e define a paleta compartilhada:

- `primary`: esmeralda, usada nos botões, links e destaques.
- `surface`: slate, usada nos fundos, bordas e textos neutros.
- Tokens de contraste, hover e estado ativo para os componentes PrimeNG.

O [theme.css](src/theme.css) importa `tailwindcss-primeui`, que disponibiliza essas cores como classes Tailwind:

```html
<section class="rounded-2xl border border-surface-200 bg-surface-0 p-6">
  <h2 class="text-surface-900">My accounts</h2>
  <p class="text-surface-500">Manage your balances.</p>
  <button class="bg-primary text-primary-contrast hover:bg-primary-emphasis">
    New account
  </button>
</section>
```

Também estão disponíveis escalas como `bg-primary-50`, `text-primary-600` e `bg-surface-100`. Para SCSS, utilize os tokens CSS, por exemplo `var(--p-primary-color)` e `var(--p-text-color)`.

A ordem das camadas é `theme, base, primeng, components, utilities`, definida também em [app.config.ts](src/app/app.config.ts). Assim, as classes utilitárias podem personalizar componentes PrimeNG sem `!important`. Evite regras globais como `* { color: ... }`, que impedem a herança correta das cores.

Para alterar a identidade visual, comece pelo preset. Os imports do Tailwind ficam em CSS separado para evitar que Sass resolva incorretamente imports internos dos pacotes.

O seletor de modo escuro do PrimeNG é `.my-app-dark`. O preset contém tokens escuros, mas não há alternador de tema e os layouts ainda precisam de adaptação completa para esse modo.

## Ícones e animações

Os ícones utilizam `@primeicons/angular`. Para nomes dinâmicos, importe `PIcon` de `@primeicons/angular/p-icon` no componente:

```html
<svg pIcon="wallet" size="20" aria-hidden="true"></svg>
```

Botões compostos apenas por um ícone devem ter um `aria-label` descritivo.

A página pública abre diretamente, sem splash screen. A diretiva `appReveal` usa `IntersectionObserver` para revelar seções uma única vez ao entrarem na área visível. Os estilos ficam em `Components/hero/hero.scss`; a animação é desativada quando o navegador solicita movimento reduzido.

## Integração com a API

- **Autenticação:** `POST /login` devolve o access token (guardado pela [Session](src/app/core/api/session.ts)) e grava o refresh token num cookie httpOnly. O [interceptor](src/app/core/api/auth.interceptor.ts) envia `Authorization: Bearer` e, num 401, chama `POST /refresh` uma única vez e repete a requisição; se falhar, volta para o login.
- **Dados:** o [FinanceService](src/app/core/data/finance.service.ts) mantém contas e categorias em signals compartilhados pelas páginas e recarrega após cada alteração. Erros da API viram mensagens amigáveis em [api.ts](src/app/core/api/api.ts).
- **Valores:** inteiros em centavos. `money()` formata em inglês com moeda BRL; `parseMoney()` aceita `12,50` ou `12.50`.

Limitações atuais da API, contornadas ou sinalizadas na interface:

1. **Cancelar transação pendente:** não há endpoint. O botão aparece desabilitado no extrato.
2. **Status das transações:** toda transação é criada como `PENDING` e nada a conclui.
3. **Filtro `?status=` do extrato:** retorna erro 500; o filtro é feito no navegador.
4. **`GET /users/search`:** retorna objetos vazios, então a transferência para outra pessoa usa o ID da conta.
5. **Visão consolidada:** o extrato é por conta; a Overview junta as transações de todas as contas no navegador.
6. **Transferência entre usuários:** a entrada no destinatário recebe a categoria do remetente e aparece como "Uncategorized".
7. **`GET /accounts/{id}`:** não traz `isActive`; o frontend usa a lista de contas.

Consulte o [README geral](../README.md) e o [USER_EXPERIENCE.md](../USER_EXPERIENCE.md) para o domínio e os fluxos previstos.
