# RunCoach AI — Contexto do Projeto

## O que é esse produto

Um SaaS de treino personalizado com IA, focado em corrida. O diferencial é personalização real caso a caso — a IA analisa o perfil completo de cada atleta e gera planos, planilhas e ajustes contínuos com base em feedback. Não é um app genérico: é um coach digital que aprende sobre o usuário ao longo do tempo.

**Fundador:** solo founder, conhecimento intermediário de TypeScript, aprendendo fazendo.
**Estágio atual:** Mês 1 concluído ✅ — iniciando Mês 2.

---

## Stack técnica (não mudar sem discussão)

| Camada | Tecnologia | Motivo |
|--------|-----------|--------|
| Frontend + API | Next.js 14 (App Router) + TypeScript | Fullstack num repo só, deploy simples |
| Estilo | Tailwind CSS + shadcn/ui (estilo `default`) | Produtividade alta, componentes prontos |
| Banco de dados | Supabase (PostgreSQL) | Auth pronto, RLS, sem gerenciar servidor |
| Cache / Rate limit | Redis via Upstash | Serverless, grátis para começar |
| IA principal | API Anthropic (Claude Sonnet + Haiku) | Melhor custo-benefício, routing inteligente |
| IA dev/teste | Groq (llama-3.3-70b / llama-3.1-8b) | Gratuito, troca por variável de ambiente |
| Pagamentos | Stripe | Padrão de mercado, suporte a BRL recorrente |
| E-mails | Resend | Simples, boa DX, TypeScript nativo |
| Jobs assíncronos | Inngest | Geração de planos em background |
| Deploy | Vercel | Git push = deploy, preview envs automáticos |
| Testes | Vitest (unit) + Playwright (E2E) | |
| CI/CD | GitHub Actions | Lint + testes + type check + deploy |
| Observabilidade | Sentry (erros) + Axiom (logs) | |

---

## Status do Mês 1 — Concluído ✅

Tudo implementado e testado:

- **Projeto base:** Next.js 14, TypeScript strict, Tailwind, shadcn/ui (estilo `default`)
- **Banco de dados:** 5 tabelas no Supabase com RLS em todas — `profiles`, `athlete_profiles`, `training_plans`, `weekly_plans`, `session_feedback`
- **Auth:** login, cadastro, middleware de proteção de rotas
- **Onboarding:** formulário em 3 etapas que coleta dados do `athlete_profiles`
- **AI Router:** `lib/ai/router.ts` roteia por provider (`AI_PROVIDER=groq` ou `anthropic`)
- **Endpoint de teste:** `GET /api/ai/test` — remover antes de ir para produção

---

## Arquitetura de IA — regra crítica de custo

O AI Router decide qual modelo usar por tipo de tarefa:

- **Claude Sonnet / llama-3.3-70b** → geração de plano semanal, análise de progresso mensal
- **Claude Haiku / llama-3.1-8b** → respostas de chat simples, processamento de feedback

**Nunca usar Sonnet para interações simples.** Isso pode triplicar o custo de IA.

Otimizações implementadas:
- Prompt caching nativo da Anthropic (`cache_control: ephemeral`) — reduz custo de input ~60%
- Limite de tokens por modelo (Haiku: 1024, Sonnet: 4096)

Otimizações pendentes (Mês 3):
- Rate limit por usuário via Upstash
- Cache de respostas no Redis para perguntas repetidas
- Logging de custo por chamada no Axiom

Custo estimado por usuário/mês com roteamento correto: ~US$ 0,08.

---

## Decisões técnicas tomadas durante o Mês 1

- **shadcn estilo `default`** — o estilo `base-nova` (padrão do init) é incompatível com Tailwind v3. Sempre usar `default`.
- **Supabase sem generic `<Database>`** — nossa `Database` type manual não satisfaz os genéricos internos do SDK. Os clientes (`supabase-server.ts`, `supabase-browser.ts`) não usam o generic. Usar `as` cast explícito nas queries e anotar retornos nas funções de `lib/db/`. Resolver com `npx supabase gen types typescript` quando o CLI estiver configurado.
- **Zod v4** — `.issues` em vez de `.errors` para acessar erros de validação. `error:` em vez de `errorMap:` nos params.
- **AI Provider via env** — `AI_PROVIDER=groq` para dev gratuito, `AI_PROVIDER=anthropic` para produção. Trocar só a variável, sem mudar código.
- **Lógica de negócio em `lib/`** — nunca dentro de componentes React (preparação para app mobile futuro).

---

## Segurança — camadas obrigatórias

1. **Auth:** Supabase Auth (JWT). Nunca armazenar senha própria.
2. **Autorização:** Row Level Security (RLS) no Postgres ativado em todas as tabelas.
3. **Validação:** Zod em todas as rotas de API antes de qualquer lógica de negócio.
4. **Rate limiting:** Redis + Upstash Ratelimit em rotas de IA e autenticação.
5. **Secrets:** Todas as chaves em variáveis de ambiente. Nunca commitar `.env`.

---

## Estrutura de pastas atual

```
/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── cadastro/page.tsx
│   │   ├── actions.ts
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx
│   │   └── onboarding/
│   │       ├── page.tsx
│   │       ├── actions.ts
│   │       └── _components/onboarding-form.tsx
│   └── api/
│       └── ai/
│           └── test/route.ts    ← remover antes de produção
├── lib/
│   ├── ai/
│   │   ├── router.ts            ← entry point do AI Router
│   │   ├── client.ts            ← cliente Anthropic (singleton)
│   │   ├── prompts.ts           ← system prompt + contexto do atleta
│   │   ├── types.ts             ← tipos do AI Router
│   │   └── providers/
│   │       ├── anthropic.ts     ← implementação Anthropic
│   │       └── groq.ts          ← implementação Groq (dev)
│   ├── auth/
│   │   └── index.ts             ← signIn, signUp, signOut
│   ├── db/
│   │   ├── supabase-server.ts
│   │   ├── supabase-browser.ts
│   │   ├── types.ts             ← tipos manuais (substituir com CLI depois)
│   │   └── athlete-profiles.ts
│   └── validations/
│       ├── auth.ts
│       └── onboarding.ts
├── components/ui/               ← shadcn components
├── middleware.ts                 ← proteção de rotas
├── docs/
│   └── overview.md              ← documento de implementação
└── supabase/
    └── migrations/
        └── 20260423000000_initial_schema.sql
```

---

## Convenções de código

- **TypeScript strict mode** sempre ativo.
- **Async/await** — nunca `.then()` encadeado.
- **Tratamento de erro explícito** — try/catch com mensagens úteis, nunca `catch (e) {}` vazio.
- **Comentários:** explicar o *porquê*, não o *o quê*. Código deve ser autoexplicativo.
- **Variáveis de ambiente:** sempre validar com Zod no startup (`lib/env.ts`).
- **Commits:** padrão Conventional Commits (`feat:`, `fix:`, `chore:`).

---

## Modelo de negócio

| Plano | Preço | Limite IA |
|-------|-------|-----------|
| Free | Grátis | 1 plano/mês, sem chat |
| Pro | R$ 39/mês | Planos ilimitados + chat (10 msgs/dia) |
| Coach+ | R$ 89/mês | Tudo + análise avançada + suporte prioritário |

---

## Roadmap dos 4 meses

- **Mês 1:** ✅ Setup, auth, onboarding, banco, AI Router base
- **Mês 2:** Geração de plano semanal, loop de feedback, interface do dashboard
- **Mês 3:** Stripe, e-mails transacionais, jobs assíncronos, observabilidade
- **Mês 4:** Testes, polimento de UX, beta com usuários reais

---

## Versão mobile (futuro)

O produto terá um app mobile no futuro (React Native + Expo) que consumirá a mesma API e base de dados. Para facilitar essa expansão desde já:

- **Nunca colocar lógica de negócio dentro de componentes React** — toda lógica fica em funções em `lib/`
- **A API deve ser agnóstica de cliente** — os Route Handlers não podem assumir que quem consome é o web
- **Tipos compartilhados** — manter tipos TypeScript em `lib/types/` para reutilização futura no mobile
- A estrutura `App Web → API → Supabase ← App Mobile` já está suportada pela arquitetura atual

---

## O que NÃO fazer (decisões já tomadas)

- Não criar backend separado (Express/FastAPI) — tudo fica nos Route Handlers do Next.js.
- Não usar Firebase — Supabase foi escolhido por ser SQL real.
- Não usar ORM pesado (Prisma pode ser avaliado no mês 2) — começar com queries diretas no Supabase SDK.
- Não armazenar histórico completo de treinos no contexto da IA — sempre comprimir em resumos.
- Não fazer deploy em VPS gerenciado manualmente — Vercel resolve.
- Não usar shadcn estilo `base-nova` — incompatível com Tailwind v3.
- Não usar o generic `<Database>` no cliente Supabase até gerar os tipos com o CLI oficial.
