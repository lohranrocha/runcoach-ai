# RunCoach AI

> Coach de corrida personalizado com inteligência artificial.

RunCoach AI é um SaaS que gera planos de treino semanais totalmente personalizados para corredores de todos os níveis. A IA analisa o perfil de cada atleta — nível de condicionamento, volume atual, objetivo, disponibilidade e histórico de lesões — e cria sessões detalhadas com distâncias, ritmos e zonas de treino calibradas individualmente.

O diferencial é o **George**, o coach de IA que não apenas gera o plano, mas explica o raciocínio por trás de cada semana e aprende com o feedback do atleta ao longo do tempo.

---

## O que foi construído

### Autenticação e perfil
- Cadastro e login via Supabase Auth (JWT, sem senhas armazenadas)
- Onboarding em 3 etapas: nível de condicionamento, histórico de corrida e objetivo
- Proteção de rotas via middleware com renovação automática de sessão

### Geração de plano com IA
- O George gera planos semanais com sessões detalhadas: tipo de treino, distância, pace e **zona de treino em BPM** (não em percentual — mais acessível para iniciantes)
- Paces calibrados por nível de condicionamento (iniciante recebe 8:00–9:30/km para rodagens fáceis, não 6:00/km)
- Antes de exibir o plano, o George apresenta uma explicação personalizada: por que este plano foi criado para este atleta e o que esperar da semana
- Geração assíncrona via **Inngest** — a requisição retorna imediatamente e o dashboard atualiza automaticamente quando o job finaliza (Supabase Realtime)

### Loop de feedback
- Após cada sessão, o atleta registra se completou o treino, o esforço percebido (1–10) e observações livres
- O George processa o feedback e gera um resumo de 2–3 frases com reconhecimento e ponto de atenção
- Feedback salvo no banco e exibido direto no card da sessão

### Roteamento de IA e controle de custo
- **AI Router** direciona cada tarefa para o modelo correto por complexidade:
  - Geração de plano semanal → Claude Sonnet (raciocínio complexo)
  - Processamento de feedback e chat → Claude Haiku (tarefa simples, custo baixo)
- Em desenvolvimento: Groq gratuito como substituto (llama-3.3-70b ≈ Sonnet, llama-3.1-8b ≈ Haiku)
- Troca entre providers com uma variável de ambiente — zero mudança de código
- Prompt caching nativo da Anthropic (`cache_control: ephemeral`) — reduz custo de tokens em ~60%
- Custo estimado com roteamento correto: **~US$ 0,08 por usuário/mês**

### Monetização
- Integração completa com **Stripe**: checkout, portal de assinatura e webhooks
- 3 planos: Free (1 plano/mês), Pro (R$39/mês, ilimitado + chat), Coach+ (R$89/mês, análise avançada)
- Limites enforçados server-side na rota de geração — usuário Free bloqueado após 1 plano/mês com redirecionamento para upgrade

### Infraestrutura e confiabilidade
- **Inngest** para jobs assíncronos com retry automático (2x em caso de falha na IA)
- **Upstash Redis** para rate limiting por sliding window — Free: 2 chamadas de IA/hora, Pro: 20/hora, Coach+: 60/hora
- **Resend** para e-mails transacionais: boas-vindas no cadastro e notificação quando o plano está pronto
- **Sentry** para captura de erros em produção com sampling configurável
- Logs estruturados de custo de IA (`ai.call`) para ingestão no **Axiom** via Vercel Log Drain

### Banco de dados
- PostgreSQL no Supabase com **Row Level Security** em todas as tabelas — cada usuário só acessa seus próprios dados
- 5 tabelas: `profiles`, `athlete_profiles`, `training_plans`, `weekly_plans`, `session_feedback`
- Sessões de treino armazenadas como JSONB com schema tipado em TypeScript
- Migrations versionadas em SQL puro

---

## Stack

| Camada | Tecnologia | Motivo |
|--------|-----------|--------|
| Frontend + API | Next.js 14 (App Router) + TypeScript | Fullstack em um repositório, deploy simples |
| Estilo | Tailwind CSS + shadcn/ui | Alta produtividade, componentes prontos |
| Banco de dados | Supabase (PostgreSQL) | Auth integrado, RLS, sem servidor para gerenciar |
| IA principal | Anthropic Claude Sonnet + Haiku | Melhor custo-benefício, prompt caching nativo |
| IA desenvolvimento | Groq (llama-3.3-70b / llama-3.1-8b) | Gratuito, substituto direto via variável de ambiente |
| Jobs assíncronos | Inngest | Geração de planos em background com retry |
| Pagamentos | Stripe | Padrão de mercado, suporte a BRL recorrente |
| E-mails | Resend | DX excelente, TypeScript nativo |
| Cache / Rate limit | Upstash Redis | Serverless, sem custo para começar |
| Deploy | Vercel | Git push = deploy, preview environments automáticos |
| Erros | Sentry | Captura de exceções em produção |
| Logs | Axiom | Análise de custo de IA por usuário |

---

## Arquitetura

```
Usuário
  │
  ▼
Next.js App Router
  ├── Server Components  →  Supabase (leitura de dados)
  ├── Client Components  →  Interações, formulários, dialogs
  └── Route Handlers     →  API REST
        ├── /api/plans/generate   →  Inngest (job assíncrono)
        ├── /api/feedback         →  AI Router → Claude Haiku
        ├── /api/stripe/*         →  Stripe SDK
        └── /api/webhooks/stripe  →  Atualiza assinatura no banco

Inngest Worker
  └── generate-weekly-plan
        ├── Step 1: busca perfil do atleta
        ├── Step 2: resolve contexto do plano (semana nova ou existente)
        ├── Step 3: chama AI Router → Claude Sonnet
        ├── Step 4: salva weekly_plan no Supabase
        └── Step 5: envia e-mail via Resend

Supabase Realtime
  └── Dashboard escuta INSERT em weekly_plans
        └── Abre dialog do George quando o plano fica pronto
```

---

## Roadmap

- [x] **Mês 1** — Setup, auth, onboarding, banco de dados, AI Router base
- [x] **Mês 2** — Geração de plano semanal, loop de feedback, dashboard funcional
- [x] **Mês 3** — Stripe, Inngest, Resend, Upstash, Sentry, Axiom
- [ ] **Mês 4** — Testes automatizados (Vitest + Playwright), polimento de UX, beta com usuários reais
