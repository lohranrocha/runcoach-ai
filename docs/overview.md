# RunCoach AI — Overview de Implementação

> Documento vivo. Atualizado a cada funcionalidade entregue.
> Última atualização: Abril/2026 — Mês 1

---

## O produto

SaaS de treino de corrida personalizado com IA. O usuário se cadastra, preenche seu perfil de atleta e recebe planos de treino semanais gerados por inteligência artificial, com ajustes contínuos baseados no feedback pós-treino.

**Planos disponíveis:** Free (1 plano/mês) · Pro R$39/mês · Coach+ R$89/mês

---

## Mês 1 — Fundação

### 1. Infraestrutura e configuração

**Stack implementada:**
- **Frontend + API:** Next.js 14 com App Router (tudo em um repositório só)
- **Estilo:** Tailwind CSS + shadcn/ui (componentes prontos)
- **Banco de dados:** Supabase (PostgreSQL na nuvem, sem servidor para gerenciar)
- **Autenticação:** Supabase Auth (JWT, sem armazenar senhas)
- **Deploy futuro:** Vercel

**Estrutura de pastas:**
```
app/
  (auth)/        → páginas públicas (login, cadastro)
  (dashboard)/   → páginas autenticadas (onboarding, dashboard)
  api/           → endpoints de API
lib/
  auth/          → lógica de autenticação
  db/            → queries do banco de dados
  ai/            → AI Router (em implementação)
  validations/   → schemas de validação Zod
components/ui/   → componentes de interface (shadcn)
supabase/
  migrations/    → histórico de mudanças no banco
```

---

### 2. Banco de dados

Cinco tabelas criadas, todas com **Row Level Security (RLS)** ativo — cada usuário só acessa seus próprios dados.

#### `profiles`
Dados públicos do usuário. Criada automaticamente quando o usuário se cadastra (via trigger no banco).

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | Mesmo ID do usuário no sistema de auth |
| full_name | Texto | Nome completo |
| avatar_url | Texto | URL da foto de perfil |
| created_at | Data/hora | Data de criação |
| updated_at | Data/hora | Última atualização (automático) |

#### `athlete_profiles`
Dados específicos de corrida do atleta. Preenchidos no onboarding.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | FK para profiles |
| fitness_level | Enum | beginner / intermediate / advanced / elite |
| weekly_mileage_km | Inteiro | Km por semana atual |
| running_goal | Texto | Objetivo livre descrito pelo atleta |
| goal_race_distance | Enum | 5k / 10k / half_marathon / marathon / ultra |
| goal_race_date | Data | Data da prova alvo (opcional) |
| injuries | Array de texto | Lesões ou restrições físicas |
| available_days_per_week | Inteiro | Dias disponíveis para treinar (1-7) |
| preferred_training_time | Enum | morning / afternoon / evening |
| onboarding_completed_at | Data/hora | Preenchido quando o onboarding é concluído |

#### `training_plans`
Plano geral de treino gerado pela IA para um objetivo específico.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | Identificador único |
| user_id | UUID | FK para profiles |
| title | Texto | Nome do plano |
| description | Texto | Descrição geral |
| goal_race_distance | Texto | Distância alvo |
| goal_race_date | Data | Data da prova |
| start_date / end_date | Data | Período do plano |
| status | Enum | draft / active / completed / archived |
| ai_model_used | Texto | Qual modelo gerou o plano (Sonnet ou Haiku) |

#### `weekly_plans`
Semana de treino dentro de um plano. As sessões ficam em JSONB (estrutura flexível).

| Campo | Tipo | Descrição |
|-------|------|-----------|
| training_plan_id | UUID | FK para training_plans |
| week_number | Inteiro | Número da semana no plano |
| total_km | Número | Total de km da semana |
| focus | Texto | Foco da semana (ex: "rodagem base", "treino de velocidade") |
| sessions | JSONB | Lista de sessões com detalhes de cada treino |
| status | Enum | pending / active / completed |

#### `session_feedback`
Feedback do atleta após cada sessão de treino.

| Campo | Tipo | Descrição |
|-------|------|-----------|
| weekly_plan_id | UUID | FK para weekly_plans |
| session_date | Data | Data da sessão |
| completed | Boolean | Se o treino foi feito ou não |
| perceived_effort | Inteiro | Esforço percebido de 1 a 10 |
| notes | Texto | Observações livres do atleta |
| ai_summary | Texto | Resumo gerado pela IA sobre o feedback |

---

### 3. Autenticação

**Fluxo implementado:**

```
Visitante → /login ou /cadastro
  ↓ (após autenticar)
Usuário autenticado → /onboarding (se perfil não preenchido)
  ↓ (após onboarding)
Dashboard → /dashboard
```

**Proteção de rotas:** Um middleware verifica o token JWT em toda requisição. Se o usuário não está logado, é redirecionado para `/login`. Se está logado e tenta acessar `/login` ou `/cadastro`, vai direto pro dashboard.

**Tela de Login (`/login`):**
- Campo de e-mail
- Campo de senha
- Link para cadastro
- Mensagem de erro inline (e-mail ou senha incorretos)

**Tela de Cadastro (`/cadastro`):**
- Nome completo
- E-mail
- Senha (mínimo 8 caracteres)
- Confirmação de senha
- Se o Supabase exigir confirmação de e-mail: exibe mensagem pedindo para verificar a caixa de entrada

**Pontos para avaliar e melhorar no futuro:**
- Adicionar login com Google (OAuth)
- "Esqueci minha senha" (reset por e-mail)
- Confirmação de e-mail obrigatória vs. login imediato (atualmente configurável no Supabase)

---

### 4. Onboarding

Formulário em 3 etapas que coleta os dados do atleta para personalizar os treinos. Só é exibido uma vez — após completar, o usuário vai direto ao dashboard nas próximas sessões.

**Etapa 1 — Sobre você**
- Nome completo (pré-preenchido com o nome do cadastro, editável)
- Nível de condicionamento:
  - Iniciante (corro há menos de 1 ano)
  - Intermediário (corro regularmente há 1-3 anos)
  - Avançado (corro há mais de 3 anos)
  - Elite (compito regularmente)
- Horário preferido para treinar: Manhã / Tarde / Noite

**Etapa 2 — Seu histórico de corrida**
- Km por semana atual (número livre)
- Dias disponíveis para treinar por semana (1 a 7)
- Lesões ou restrições físicas (texto livre, opcional)

**Etapa 3 — Seu objetivo**
- Objetivo em texto livre (mínimo 10 caracteres) — ex: "Completar minha primeira maratona em menos de 4 horas"
- Distância alvo (opcional): 5k / 10k / Meia Maratona / Maratona / Ultra
- Data da prova (opcional, aparece só se distância for selecionada)

**Pontos para avaliar e melhorar no futuro:**
- Adicionar campo de data de nascimento (útil para calcular zonas de frequência cardíaca)
- Separar "lesões ativas" de "histórico de lesões"
- Perguntar se o atleta usa GPS/smartwatch e qual marca (integração futura)
- Adicionar campo para melhor tempo em determinada distância (ritmo de referência para a IA)
- Confirmar email antes de liberar o onboarding
- Permitir editar o perfil de atleta depois pelo dashboard (hoje o banco suporta, mas não há UI)

**Status:** ✅ Testado e funcionando

---

### 5. AI Router (`lib/ai/`)

Camada que decide qual modelo usar por tipo de tarefa, otimizando custo sem perder qualidade.

**Regra de roteamento:**

| Tarefa | Modelo | Motivo |
|--------|--------|--------|
| Gerar plano semanal | Claude Sonnet | Raciocínio complexo, periodização |
| Analisar progresso mensal | Claude Sonnet | Análise de dados e tendências |
| Processar feedback pós-treino | Claude Haiku | Tarefa simples, resposta rápida |
| Chat com o coach | Claude Haiku | Interação simples, custo baixo |

**Custo estimado com roteamento correto:** ~US$ 0,08 por usuário/mês

**Otimizações implementadas:**
- **Prompt caching nativo da Anthropic** (`cache_control: ephemeral`) — o system prompt é cacheado por 5 minutos na Anthropic, reduzindo o custo de tokens de input em ~60% nas chamadas seguintes
- **Limite de tokens por modelo** — Haiku limitado a 1.024 tokens de output; Sonnet a 4.096
- **Singleton do cliente** — uma única instância do cliente Anthropic é reutilizada por toda a aplicação

**Contexto enviado para a IA em cada chamada:**
1. **System prompt base** (cacheado) — define o comportamento e regras do coach
2. **Perfil do atleta** — nível, volume, objetivo, dias disponíveis, lesões, prova alvo
3. **Contexto extra** — histórico resumido ou instrução específica por tarefa

**Pontos para avaliar e melhorar no futuro:**
- Adicionar cache de respostas no Redis (para perguntas idênticas não chamarem a API)
- Implementar rate limiting por usuário (via Upstash) — Mês 3
- Adicionar logging de custo por chamada (via Axiom) — Mês 3
- Comprimir histórico de feedback antes de enviar para a IA (evitar crescimento de contexto)

**Status:** ✅ Implementado

---

## Mês 1 — Concluído ✅

---

## Próximos meses

**Mês 2:** Geração de plano semanal pela IA, loop de feedback pós-treino, interface do dashboard

**Mês 3:** Pagamentos (Stripe), e-mails transacionais (Resend), jobs em background (Inngest), observabilidade (Sentry + Axiom)

**Mês 4:** Testes automatizados, polimento de UX, beta com usuários reais
