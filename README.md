# ✈️ Planejador de Férias Personalizado

> Aplicação web **zero-`node_modules`** construída em **Deno 2 + Hono + Preact/HTM**, com suporte híbrido para execução local e deploy **custo zero** em **Firebase Hosting**, autenticação **Google OAuth 2.0**, persistência privada em **Google Drive** (`viagem-planner.json`), mapa interativo (**Google Maps JS API** com fallback **Leaflet/Esri**) e previsão do tempo dinâmica (**Open-Meteo**).

[![Runtime](https://img.shields.io/badge/Runtime-Deno%202.9-000000?logo=deno&logoColor=white)](https://deno.com/)
[![Backend](https://img.shields.io/badge/API-Hono%20(JSR)-E36002)](https://hono.dev/)
[![Frontend](https://img.shields.io/badge/UI-Preact%20%2B%20HTM%20%2B%20Tailwind-673AB8)](https://preactjs.com/)
[![Hosting](https://img.shields.io/badge/Deploy-Firebase%20Hosting%20(Spark)-FFCA28?logo=firebase&logoColor=black)](https://planejadorferiasleandro.web.app)
[![Gitflow](https://img.shields.io/badge/Workflow-Gitflow-0891b2)](#-estratégia-de-gitflow)

---

## 🧭 Visão Geral

O **Planejador de Férias** unifica o controle detalhado de planilhas financeiras e logísticas com a experiência visual e geográfica de aplicativos como o Wanderlog, operando sem dependências `node_modules` e com custo de infraestrutura **R$ 0,00/mês**.

### Principais Capacidades
- **Roteiro Dia a Dia + Mapa Sincronizado:** Grade editável por período (**☀️ Manhã**, **🌴 Tarde**, **🌙 Noite**), hotel da noite e notas de transporte público, integrada a um mapa interativo com pins numerados em formato de gota.
- **Gestão Completa de Viagens (Multi-trip):** Suporta múltiplas viagens reaproveitando dados recorrentes de passageiros e lista padrão de lembranças.
- **Cotações em 1 Clique:** Atalhos contextualizados para **Google Flights / Skyscanner / Jetstar / Virgin Australia** (voos), **Google Hotels / Booking / Hoteis.com** (hospedagens) e **Site Oficial / Viator / GetYourGuide** (passeios).
- **Soma Preços Multi-moeda:** Conversor configurável (`AUD/USD → BRL`) com cálculo automático de **Valor Total**, **Valor Pago Antecipado** e **Saldo Para Pagar**.
- **Clima Inteligente:** Consulta a API pública **Open-Meteo** para os dias exatos de permanência em cada cidade (previsão oficial nos últimos 16 dias; histórico real do mesmo período do ano anterior quando faltam mais de 16 dias) + link direto para **AccuWeather**.
- **Privacidade & Dados Sensíveis:** Campos críticos (CPF, passaporte, nascimento, telefone, e-mail) mascarados por padrão com botão de exibição e cópia rápida para clipboard, além de alerta automático para a regra de validade de 6 meses do passaporte.

---

## 🏗️ Arquitetura do Sistema

O projeto opera em **arquitetura dual (Híbrida)** utilizando exatamente a mesma base de interface em `public/`:

```mermaid
flowchart TB
    Browser["🌐 Navegador (Preact + HTM + Tailwind + Map)"]

    subgraph LocalMode["Modo Local (Deno Dev / Container)"]
        DenoServer["🦕 Deno 2 + Hono (main.ts)"]
        AuthMod["🔐 Auth & Sessão HMAC (src/auth.ts)"]
        DriveMod["☁️ Google Drive Client (src/drive.ts)"]
        StoreMod["💾 JSON Store Atomic (src/store.ts)"]
        DiskJSON[("📄 data/planner.json & data/oauth.json")]
    end

    subgraph CloudMode["Modo Estático (Firebase Hosting — R$ 0,00)"]
        FB["🔥 Firebase Hosting CDN (*.web.app)"]
        GIS["🪪 Google Identity Services (public/js/drive_client.js)"]
    end

    subgraph ExternalAPIs["APIs Externas"]
        GDrive[("☁️ Google Drive API v3 (viagem-planner.json)")]
        GMaps["🗺️ Google Maps JS API"]
        OpenMeteo["🌤️ Open-Meteo Forecast & Archive"]
    end

    Browser -->|Local: /api/* e /auth/*| DenoServer
    DenoServer --> AuthMod
    DenoServer --> StoreMod
    DenoServer --> DriveMod
    StoreMod --> DiskJSON
    DriveMod --> GDrive

    Browser -->|Produção: estático| FB
    Browser -->|OAuth Popup + Drive direto| GIS
    GIS --> GDrive

    Browser --> GMaps
    Browser --> OpenMeteo
```

### Modos de Execução
| Modo | Autenticação | Persistência Primária | Custo |
| :--- | :--- | :--- | :--- |
| **Local (`deno task dev`)** | OAuth 2.0 server-side + cookie `HttpOnly` assinado HMAC-SHA256 | `data/planner.json` + espelhamento automático no Google Drive | R$ 0,00 |
| **Produção (`Firebase Hosting`)** | Google Identity Services (GIS) direto no navegador com trava por e-mail | Google Drive (`viagem-planner.json`, escopo `drive.file`) | R$ 0,00 (Plano Spark) |

---

## 🧩 Estrutura de Arquivos & Componentes

```text
.
├── main.ts                      # Entrypoint Deno + Hono (API REST, OAuth callbacks e static serving)
├── deno.json                    # Configuração Deno ("nodeModulesDir": "none", JSR imports e tasks)
├── firebase.json                # Configuração de deploy estático no Firebase Hosting
├── .firebaserc                  # Binding do projeto Firebase
├── Dockerfile                   # Imagem enxuta denoland/deno:alpine para deploy opcional em Cloud Run
├── src/
│   ├── types.ts                 # Contratos TypeScript de Trip, Flight, Hotel, POI, Budget, etc.
│   ├── store.ts                 # Persistência atômica em disco com cache em memória
│   ├── seed.ts                  # Seed estrutural inicial (sem dados pessoais sensíveis)
│   ├── auth.ts                  # Fluxo OAuth 2.0, refresh token e sessão HMAC-SHA256
│   └── drive.ts                 # Integração REST com Google Drive API v3 (multipart/media)
└── public/
    ├── index.html               # Shell HTML com import de estilos compilados, Leaflet e GIS
    ├── tailwind.css             # CSS estático pré-compilado e minificado (zero Play CDN em runtime)
    ├── styles.css               # Gradientes de períodos do dia e ajustes visuais
    ├── images/                  # Assets locais otimizados (hero-australia, sydney, whitsundays, goldcoast)
    ├── vendor/                  # Dependências vendorizadas localmente (preact-htm.js, leaflet.js/css)
    └── js/
        ├── app.js               # Shell da aplicação, detecção automática de modo (Deno vs Static) e roteamento de abas
        ├── drive_client.js      # Cliente OAuth GIS + Google Drive API v3 no navegador
        ├── map.js               # Engine de mapa (Google Maps JS API + pins SVG numerados + fallback Leaflet/Esri)
        ├── utils.js             # Formatadores BRL/AUD/USD, datas, regra de 6 meses do passaporte e export JSON
        ├── tabs_core.js         # Componentes: OverviewTab, ItineraryTab, FlightsTab, HotelsTab
        └── tabs_extra.js        # Componentes: ToursAndPoisTab, BudgetTab, SouvenirsTab, DocsAndChecklistTab, WeatherTab
```

### Catálogo de Componentes de UI
1. **`OverviewTab`**: Banner hero, alerta de validade de passaporte, KPIs interativos com barra de progresso do orçamento, cards fotográficos por base e resumo de prazos.
2. **`ItineraryTab` + `TripMap`**: Visualização dia a dia com filtro por base, edição inline sob demanda (`onChange`) e mapa sincronizado por dia com troca `Mapa / Satélite` e `Ajustar mapa`.
3. **`FlightsTab`**: Cartões de voos internacionais e domésticos com status editável, valor editável e links diretos para cotação de trechos em aberto.
4. **`HotelsTab`**: Comparativo de hospedagens por base com edição inline de preço e links para **Google Hotels**, **Booking** e **Hoteis.com**.
5. **`ToursAndPoisTab`**: Estratégia de compra de passeios pagos (links para site oficial, Viator e GetYourGuide) e catálogo filtrável de pontos de interesse.
6. **`BudgetTab`**: Planilha financeira com câmbio configurável, cálculo de saldo devedor e totalizadores automáticos.
7. **`SouvenirsTab`**: Controle nominal de lembranças com tipo, item específico, status e custo alocado.
8. **`DocsAndChecklistTab`**: Dados do passageiro com mascaramento padrão + cópia rápida, informações de visto/vacina/seguro/eSIM e checklist cronológico totalmente editável.
9. **`WeatherTab`**: Integração automática com **Open-Meteo** (previsão real ou referência histórica exata dos dias da viagem) + atalho **AccuWeather**.

---

## 🔒 Segurança e Privacidade

- **Zero segredos versionados:** O arquivo `.gitignore` bloqueia `data/`, `.env*` e logs locais (`data/planner.json` e `data/oauth.json` nunca vão para o repositório nem para o Firebase Hosting).
- **Escopo mínimo no Google Drive:** Utiliza `https://www.googleapis.com/auth/drive.file`, concedendo acesso apenas ao arquivo `viagem-planner.json` criado pelo próprio aplicativo.
- **Controle de acesso:** Validação de e-mail autorizado (`ALLOWED_EMAIL`) tanto no backend Deno quanto no cliente estático GIS.
- **Proteção de chaves:** A chave da **Google Maps JavaScript API** permanece armazenada no JSON privado do usuário (carregada apenas após autenticação) e deve ser restringida por HTTP Referrer no Google Cloud Console.

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Deno 2.x](https://deno.com/) instalado (`deno --version`)

### Comandos
```bash
# Clonar repositório
git clone https://github.com/leandrodfs/planejador-ferias.git
cd planejador-ferias

# Iniciar servidor de desenvolvimento com hot-reload (--watch)
deno task dev
```

Acesse **`http://localhost:8000`**.

### Tasks e Endpoints Principais
- `deno task dev` — Inicia servidor local na porta `8000` (ou `PORT` via env) com `--watch`.
- `deno task start` — Inicia servidor em modo produção.
- `GET /api/health` — Healthcheck do runtime Deno.
- `GET /auth/status` — Estado da autenticação e modo Drive.
- `GET /api/db` / `PUT /api/db` — Leitura e persistência da base completa.
- `PUT /api/trips/:id` / `POST /api/trips` — Atualização e criação de viagens.

---

## 🌿 Estratégia de Gitflow

Este repositório adota o modelo **Gitflow** para organização de entregas:

| Branch | Finalidade |
| :--- | :--- |
| `main` | Código estável em produção (espelha o que está publicado no Firebase Hosting). |
| `develop` | Branch principal de integração contínua para novas funcionalidades e melhorias. |
| `feature/*` | Desenvolvimento isolado de novas abas, integrações ou ajustes de UI (derivadas de `develop`). |
| `release/*` | Preparação de versão, ajustes finos e validação antes de mergear em `main` e `develop`. |
| `hotfix/*` | Correções urgentes em produção (derivadas de `main` e mergeadas de volta em `main` e `develop`). |

### Fluxo padrão de contribuição
```bash
# Criar uma nova feature a partir de develop
git checkout develop
git pull origin develop
git checkout -b feature/nome-da-feature

# Após finalizar e validar (deno check main.ts)
git checkout develop
git merge --no-ff feature/nome-da-feature
git push origin develop
```
