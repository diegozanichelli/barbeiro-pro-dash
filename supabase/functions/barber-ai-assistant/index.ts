import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

// ============================================
// UTILIDADES DE DATA (MANAUS GMT-4)
// ============================================

function getManausDate(): Date {
  const now = new Date();
  const manausOffset = -4 * 60;
  const localOffset = now.getTimezoneOffset();
  return new Date(now.getTime() + (localOffset + manausOffset) * 60000);
}

function getManausDateString(): string {
  return formatManausDate(getManausDate());
}

function formatManausDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retorna a hora atual em Manaus (0-23)
 */
function getManausHour(): number {
  const manausDate = getManausDate();
  return manausDate.getHours();
}

// ============================================
// CORS
// ============================================

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// TIPOS
// ============================================

interface DailyInsightRequest {
  type: 'daily_insight';
  barberId: string;
  organizationId: string;
  barberName: string;
  monthlyGoal: number;
  soldToday: number;
  soldThisMonth: number;
  daysRemaining: number;
  dailyTarget: number;
  forceRefresh?: boolean;
}

interface SalesHelpRequest {
  type: 'sales_help';
  barberId: string;
  organizationId: string;
  scenario: string;
}

interface WarPlanRequest {
  type: 'war_plan';
  barberId: string;
  organizationId: string;
  barberName: string;
  monthlyGoal: number;
  soldThisMonth: number;
  dailyTarget: number;
  dailyTargetCommission?: number;
  todayRevenue: number;
  daysRemaining: number;
  clientsInAgenda: number;
}

type RequestBody = DailyInsightRequest | SalesHelpRequest | WarPlanRequest;

interface DayStats {
  ticketMedio: number;
  totalServicos: number;
  totalProdutos: number;
  mixProdutos: number;
  mixServicos: number;
  servicosVendidos: Record<string, number>;
  produtosVendidos: Record<string, number>;
  clientesAtendidos: number;
  comissaoTotal: number;
  servicosExtras: number;
  servicosBasicos: number;
  ultimoServicoVendido: string | null;
  ultimoProdutoVendido: string | null;
}

interface RecentDay {
  date: string;
  commission_earned: number;
  clients_count: number;
}

interface TrendAnalysis {
  recentDays: RecentDay[];
  todayCommission: number;
  dailyGoal: number;
  avgDailyCommission: number;
  // Análise de tendência
  isBelowAverage: boolean;       // Hoje < 70% da meta/média
  isConsecutiveLows: boolean;    // 3 dias seguidos abaixo da meta
  isConsecutiveHighs: boolean;   // 3 dias seguidos acima da meta
  streakType: 'high' | 'low' | 'neutral';
  streakDays: number;
}

interface HistoricalStats {
  topService: { name: string; count: number } | null;
  topProduct: { name: string; count: number } | null;
  forgottenServices: string[];
  forgottenProducts: string[];
  avgTicket30d: number;
  totalClients30d: number;
  totalRevenue30d: number;
  daysWorked: number;
  avgDailyCommission: number;
  productConversionRate: number;
  extrasRatio: number;
  totalProducts: number;
  totalServices: number;
  serviceCount: Record<string, number>;
  productCount: Record<string, number>;
  categoryCount: Record<string, number>;
  dayOfWeekSales: Record<number, number>;
  managerTransactionsCount: number;
  barberTransactionsCount: number;
}

// ============================================
// MOTOR DE REGRAS - TEMPLATES (TOM: FECHAMENTO DE DIA)
// ============================================

const TEMPLATES = {
  // 1. Meta Batida (prioridade máxima - celebração!)
  goal_achieved: (name: string, sold: number, goal: number): string => {
    const percentage = ((sold / goal) * 100).toFixed(0);
    return `Monstro Sagrado, ${name}! 🏆

🟢 Faturamento: R$ ${sold.toFixed(2)} | 🎯 Meta: R$ ${goal.toFixed(2)} (${percentage}%)

> "O que vier agora é lucro puro. Amanhã, tente bater seu recorde pessoal!"

Descanse hoje, você mereceu. Amanhã é dia de fazer história! 🚀`;
  },

  // 2. Zero Produtos (com >= 2 clientes)
  zero_products: (name: string, clients: number): string => {
    return `Fala ${name}! O corte estava ótimo, mas zerar produtos é deixar dinheiro na mesa.

⚠️ 0 produtos vendidos hoje com ${clients} clientes.

> "Amanhã, o primeiro cliente já sai com um produto na mão. Pomada, Balm ou Shampoo - não importa, mas alguém leva!"

Organize sua vitrine antes de ir embora. Amanhã é dia de virar esse jogo! 💈`;
  },

  // 3. Ticket Baixo (< R$ 50)
  low_ticket: (name: string, ticket: number): string => {
    return `Alerta Vermelho, ${name}! Seu ticket ficou baixo hoje.

📉 Ticket Médio: R$ ${ticket.toFixed(2)} (Meta: R$ 50+)
⚠️ Você vendeu apenas o básico.

> "Amanhã, foque em oferecer Barba ou Sobrancelha para CADA cliente. O visual completo tem outro impacto - e outra comissão."

Estratégia nova para amanhã: todo cliente é oportunidade de combo! 💰`;
  },

  // 4. Sem Extras (com >= 2 clientes)
  no_extras: (name: string, clients: number): string => {
    return `Fala ${name}!

⚠️ ${clients} clientes atendidos hoje mas ZERO serviços extras.
📉 É dinheiro que ficou na mesa!

> "Amanhã, para cada corte, já tenha na ponta da língua: 'Vamos alinhar a sobrancelha? Fecha o visual em 3 minutos.'"

Prepare seu script antes de dormir. Amanhã é dia de extras! 🎯`;
  },

  // 5a. Turno Ativo (Zero dados, mas é cedo - antes das 19h)
  active_shift: (name: string): string => {
    return `Foco total na cadeira, ${name}! 💈

⏳ O dia está rolando. Mantenha o foco em aumentar o ticket de quem senta agora.

> "Eu sei que você lança tudo no final do dia. Enquanto isso, não deixe o cliente sair só com o Básico. Ofereça um acabamento ou produto agora à tarde!"

Anote tudo para lançar mais tarde! 📝`;
  },

  // 5b. Alerta de Esquecimento (Zero dados, pós-expediente - após 19h)
  forgot_to_log: (name: string): string => {
    return `Dia de folga ou esqueceu de lançar? 🤔

⚠️ O sistema ainda não recebeu sua produção de hoje.

> "Se você trabalhou hoje, corra e lance agora para garantir sua pontuação no ranking! Se foi folga, prepare a agenda de amanhã mandando mensagem para 3 clientes."

Não perca a contagem do dia! 📅`;
  },

  // 6. Ticket de Elite (Ticket alto > R$ 70)
  elite_ticket: (name: string, ticket: number): string => {
    return `Você deu aula de valor hoje, ${name}! 🎩

💎 Ticket Médio: R$ ${ticket.toFixed(2)}
✅ Você trabalhou com inteligência, não com quantidade.

> "Hoje você provou que qualidade vence quantidade. Seu desafio para amanhã: manter esse padrão e tentar vender um produto para fechar o ciclo completo."

Descanse, você mereceu. 😎`;
  },

  // 7. Sniper (90-99% da meta mensal)
  sniper: (name: string, remaining: number, sold: number, goal: number): string => {
    const percentage = ((sold / goal) * 100).toFixed(0);
    return `Na trave! Falta muito pouco. ⚽

🤏 Faltam só R$ ${remaining.toFixed(2)} para bater a meta do mês!
📊 Você está em ${percentage}% da meta.

> "Amanhã é o dia da vitória. Já chegue na barbearia focado em vender aquele combo completo para o primeiro cliente do dia."

Amanhã essa meta cai! 🎯`;
  },

  // 8. Modo Fábrica (Muitos clientes, ticket baixo)
  factory_mode: (name: string, clients: number, ticket: number): string => {
    return `Você suou muito, mas lucrou menos do que podia, ${name}. 📉

🏃‍♂️ ${clients} clientes atendidos hoje
💸 Ticket baixo: R$ ${ticket.toFixed(2)}

> "Você correu uma maratona hoje. Amanhã, desacelere. Tente atender um cliente a menos, mas gaste mais tempo oferecendo Barba ou Sobrancelha. Trabalhe melhor, não mais."

Estratégia nova para amanhã: qualidade sobre quantidade! 🧠`;
  },

  // 9. Rei dos Produtos (Alta conversão de produtos)
  product_king: (name: string, products: number, clients: number): string => {
    const conversionRate = ((products / clients) * 100).toFixed(0);
    return `O Rei do Home Care! 🛍️

🔥 Você vendeu produto para ${conversionRate}% dos seus clientes hoje!
📦 ${products} produtos vendidos para ${clients} clientes.

> "Excelente fechamento. O cliente que leva produto volta mais fiel. Amanhã, tente ensinar essa técnica para um colega que está com dificuldade."

Mantenha esse ritmo a semana toda! 👑`;
  },

  // 10. High Performer (3 dias consecutivos acima da meta)
  high_performer: (name: string, streakDays: number): string => {
    return `Você está "on fire", ${name}! 🔥🔥🔥

🚀 ${streakDays} dias seguidos de meta batida!
🏆 Consistência de campeão.

> "Você encontrou o ritmo perfeito. Não mude nada. Continue focado no atendimento e a meta do mês virá antes do esperado."

Você é a referência da semana! ⭐`;
  },

  // 11. Alerta de Tendência (3 dias consecutivos abaixo da meta)
  consecutive_lows: (name: string, streakDays: number): string => {
    return `Luz Amarela acesa, ${name}! ⚠️

📉 ${streakDays} dias seguidos abaixo da meta.
🚨 A produção vem caindo. Precisamos quebrar esse ciclo.

> "Vamos estancar esse sangramento. Esqueça a meta do mês por enquanto. Seu foco para amanhã é um só: GANHAR O DIA. Faça o básico bem feito e garanta a meta diária."

Quebre esse ciclo amanhã a todo custo! 💪`;
  },

  // 12. Dia Off (Hoje abaixo de 70% da média/meta)
  day_off: (name: string, todayValue: number, expectedValue: number): string => {
    const percentage = ((todayValue / expectedValue) * 100).toFixed(0);
    return `Hoje o ritmo foi mais lento, ${name}. 🐢

📉 Faturamento de R$ ${todayValue.toFixed(2)} (${percentage}% do esperado)
⚠️ Ficou bem abaixo do seu potencial.

> "Todo atleta tem dias ruins. O segredo é não deixar isso virar rotina. Amanhã, chegue 10 minutos mais cedo, organize sua bancada e comece o dia atacando."

Cabeça erguida. Amanhã recuperamos isso! 💪`;
  },
};

function checkRulesEngine(
  dayStats: DayStats,
  barberName: string,
  monthlyGoal: number,
  soldThisMonth: number,
  trend?: TrendAnalysis,
  currentHour?: number
): { message: string; scenario: string } | null {
  const productsCount = Object.keys(dayStats.produtosVendidos).length > 0 
    ? Object.values(dayStats.produtosVendidos).reduce((a, b) => a + b, 0) 
    : 0;

  // ========================================
  // PRIORIDADE 1: META MENSAL BATIDA
  // ========================================
  if (monthlyGoal > 0 && soldThisMonth >= monthlyGoal) {
    return {
      message: TEMPLATES.goal_achieved(barberName, soldThisMonth, monthlyGoal),
      scenario: "goal_achieved",
    };
  }

  // ========================================
  // PRIORIDADE 2: TENDÊNCIAS (Se tiver histórico)
  // ========================================
  if (trend) {
    // 2a. High Performer (3+ dias consecutivos acima da meta)
    if (trend.isConsecutiveHighs && trend.streakDays >= 3) {
      return {
        message: TEMPLATES.high_performer(barberName, trend.streakDays),
        scenario: "high_performer",
      };
    }

    // 2b. Alerta Crítico (3+ dias consecutivos abaixo da meta)
    if (trend.isConsecutiveLows && trend.streakDays >= 3) {
      return {
        message: TEMPLATES.consecutive_lows(barberName, trend.streakDays),
        scenario: "consecutive_lows",
      };
    }

    // 2c. Dia Off (Hoje < 70% da meta/média esperada)
    if (trend.isBelowAverage && dayStats.clientesAtendidos > 0) {
      const expectedValue = trend.dailyGoal > 0 ? trend.dailyGoal : trend.avgDailyCommission;
      if (expectedValue > 0) {
        return {
          message: TEMPLATES.day_off(barberName, trend.todayCommission, expectedValue),
          scenario: "day_off",
        };
      }
    }
  }

  // ========================================
  // PRIORIDADE 3: SNIPER (90-99% da meta mensal)
  // ========================================
  if (monthlyGoal > 0) {
    const percentage = (soldThisMonth / monthlyGoal) * 100;
    const remaining = monthlyGoal - soldThisMonth;
    if (percentage >= 90 && percentage < 100) {
      return {
        message: TEMPLATES.sniper(barberName, remaining, soldThisMonth, monthlyGoal),
        scenario: "sniper",
      };
    }
  }

  // ========================================
  // PRIORIDADE 4: SITUAÇÕES DO DIA
  // ========================================

  // 4a. Zero Atendimentos - Dividido por horário
  if (dayStats.clientesAtendidos === 0) {
    const hour = currentHour ?? getManausHour();
    
    // Antes das 19h: Assumir que está trabalhando e vai lançar depois
    if (hour < 19) {
      return {
        message: TEMPLATES.active_shift(barberName),
        scenario: "active_shift",
      };
    }
    
    // Após 19h: Alerta de esquecimento
    return {
      message: TEMPLATES.forgot_to_log(barberName),
      scenario: "forgot_to_log",
    };
  }

  // 4b. Rei dos Produtos (conversão >= 50%)
  if (dayStats.clientesAtendidos >= 2 && productsCount >= dayStats.clientesAtendidos * 0.5) {
    return {
      message: TEMPLATES.product_king(barberName, productsCount, dayStats.clientesAtendidos),
      scenario: "product_king",
    };
  }

  // 4c. Ticket de Elite (> R$ 70)
  if (dayStats.ticketMedio > 70 && dayStats.clientesAtendidos >= 2) {
    return {
      message: TEMPLATES.elite_ticket(barberName, dayStats.ticketMedio),
      scenario: "elite_ticket",
    };
  }

  // 4d. Modo Fábrica (>= 6 clientes E ticket < R$ 40)
  if (dayStats.clientesAtendidos >= 6 && dayStats.ticketMedio < 40) {
    return {
      message: TEMPLATES.factory_mode(barberName, dayStats.clientesAtendidos, dayStats.ticketMedio),
      scenario: "factory_mode",
    };
  }

  // 4e. Zero Produtos (com >= 2 clientes)
  if (productsCount === 0 && dayStats.clientesAtendidos >= 2) {
    return {
      message: TEMPLATES.zero_products(barberName, dayStats.clientesAtendidos),
      scenario: "zero_products",
    };
  }

  // 4f. Ticket Baixo (< R$ 50 com > 0 clientes)
  if (dayStats.ticketMedio > 0 && dayStats.ticketMedio < 50 && dayStats.clientesAtendidos > 0) {
    return {
      message: TEMPLATES.low_ticket(barberName, dayStats.ticketMedio),
      scenario: "low_ticket",
    };
  }

  // 4g. Sem Extras (com >= 2 clientes)
  if (dayStats.servicosExtras === 0 && dayStats.clientesAtendidos >= 2) {
    return {
      message: TEMPLATES.no_extras(barberName, dayStats.clientesAtendidos),
      scenario: "no_extras",
    };
  }

  // Nenhuma regra ativada - fallback para IA
  return null;
}

// ============================================
// ANÁLISE DE TENDÊNCIA (Últimos 3 dias)
// ============================================

async function fetchTrendAnalysis(
  barberId: string,
  dailyGoal: number,
  supabase: any
): Promise<TrendAnalysis> {
  const today = getManausDate();
  const threeDaysAgo = new Date(today);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  // Buscar últimos 4 dias (inclui hoje)
  const { data: recentProductions } = await supabase
    .from("daily_productions")
    .select("date, commission_earned, clients_count, manual_clients_count")
    .eq("barber_id", barberId)
    .gte("date", formatManausDate(threeDaysAgo))
    .lte("date", formatManausDate(today))
    .order("date", { ascending: false });

  const recentDays: RecentDay[] = (recentProductions || []).map((p: any) => ({
    date: p.date,
    commission_earned: p.commission_earned || 0,
    clients_count: p.manual_clients_count || p.clients_count || 0,
  }));

  // Buscar média histórica (30 dias)
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const { data: monthlyProductions } = await supabase
    .from("daily_productions")
    .select("commission_earned, clients_count")
    .eq("barber_id", barberId)
    .gte("date", formatManausDate(thirtyDaysAgo))
    .lt("date", formatManausDate(today));

  let totalCommission30d = 0;
  let daysWorked = 0;

  if (monthlyProductions) {
    for (const prod of monthlyProductions) {
      if (prod.commission_earned > 0 || prod.clients_count > 0) {
        daysWorked++;
        totalCommission30d += prod.commission_earned || 0;
      }
    }
  }

  const avgDailyCommission = daysWorked > 0 ? totalCommission30d / daysWorked : 0;
  const referenceValue = dailyGoal > 0 ? dailyGoal : avgDailyCommission;

  // Dados de hoje
  const todayData = recentDays.find(d => d.date === formatManausDate(today));
  const todayCommission = todayData?.commission_earned || 0;

  // Análise: Hoje está abaixo de 70% do esperado?
  const isBelowAverage = referenceValue > 0 && todayCommission < referenceValue * 0.7;

  // Análise de sequência (últimos 3 dias, excluindo hoje se não tem dados)
  const pastDays = recentDays.filter(d => d.date !== formatManausDate(today)).slice(0, 3);
  
  let consecutiveHighs = 0;
  let consecutiveLows = 0;

  // Contar sequência incluindo hoje
  const allDaysToCheck = [todayData, ...pastDays].filter(Boolean);
  
  for (const day of allDaysToCheck) {
    if (!day) break;
    if (day.commission_earned >= referenceValue) {
      if (consecutiveLows > 0) break; // Quebrou a sequência de baixas
      consecutiveHighs++;
    } else {
      if (consecutiveHighs > 0) break; // Quebrou a sequência de altas
      consecutiveLows++;
    }
  }

  const isConsecutiveHighs = consecutiveHighs >= 3;
  const isConsecutiveLows = consecutiveLows >= 3;

  let streakType: 'high' | 'low' | 'neutral' = 'neutral';
  let streakDays = 0;

  if (isConsecutiveHighs) {
    streakType = 'high';
    streakDays = consecutiveHighs;
  } else if (isConsecutiveLows) {
    streakType = 'low';
    streakDays = consecutiveLows;
  }

  return {
    recentDays,
    todayCommission,
    dailyGoal,
    avgDailyCommission,
    isBelowAverage,
    isConsecutiveHighs,
    isConsecutiveLows,
    streakType,
    streakDays,
  };
}

// ============================================
// FUNÇÕES DE CACHE
// ============================================

async function getCachedCoachMessage(
  barberId: string,
  today: string,
  supabase: any
): Promise<{ message: string; lastCoachAt: Date } | null> {
  const { data } = await supabase
    .from("daily_productions")
    .select("coach_message, last_coach_at")
    .eq("barber_id", barberId)
    .eq("date", today)
    .single();

  if (data?.coach_message && data?.last_coach_at) {
    return {
      message: data.coach_message,
      lastCoachAt: new Date(data.last_coach_at),
    };
  }
  return null;
}

async function saveCoachMessageToCache(
  barberId: string,
  today: string,
  message: string,
  supabase: any
): Promise<void> {
  await supabase
    .from("daily_productions")
    .update({
      coach_message: message,
      last_coach_at: new Date().toISOString(),
    })
    .eq("barber_id", barberId)
    .eq("date", today);
}

// ============================================
// ESTATÍSTICAS HISTÓRICAS (30 DIAS)
// ============================================

async function fetchHistoricalStats(barberId: string, organizationId: string, supabase: any): Promise<HistoricalStats> {
  const today = getManausDate();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const startDate = formatManausDate(thirtyDaysAgo);
  const endDate = formatManausDate(today);

  const { data: barberTransactions } = await supabase
    .from("sale_transactions")
    .select("item_type, item_name, price_sold, commission_amount, service_category, created_at")
    .eq("barber_id", barberId)
    .eq("source", "barber")
    .gte("created_at", `${startDate}T00:00:00`)
    .lte("created_at", `${endDate}T23:59:59`);

  const { data: managerTransactions } = await supabase
    .from("sale_transactions")
    .select("item_type, item_name, price_sold, commission_amount, service_category")
    .eq("barber_id", barberId)
    .eq("source", "manager")
    .gte("created_at", `${startDate}T00:00:00`)
    .lte("created_at", `${endDate}T23:59:59`);

  const { data: productions } = await supabase
    .from("daily_productions")
    .select("clients_count, commission_earned, date, manual_clients_count")
    .eq("barber_id", barberId)
    .gte("date", startDate)
    .lte("date", endDate);

  const { data: catalogServices } = await supabase
    .from("catalog_services")
    .select("name, category")
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  const { data: catalogProducts } = await supabase
    .from("catalog_products")
    .select("name")
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  const serviceCount: Record<string, number> = {};
  const productCount: Record<string, number> = {};
  const categoryCount: Record<string, number> = {};
  let totalRevenue30d = 0;
  let totalProducts = 0;
  let totalServices = 0;

  if (barberTransactions) {
    for (const tx of barberTransactions) {
      if (tx.item_type === 'service') {
        serviceCount[tx.item_name] = (serviceCount[tx.item_name] || 0) + 1;
        totalServices++;
        const cat = tx.service_category || 'basico';
        categoryCount[cat] = (categoryCount[cat] || 0) + 1;
      } else if (tx.item_type === 'product') {
        productCount[tx.item_name] = (productCount[tx.item_name] || 0) + 1;
        totalProducts++;
      }
      totalRevenue30d += tx.price_sold || 0;
    }
  }

  const dayOfWeekSales: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  if (barberTransactions) {
    for (const tx of barberTransactions) {
      const date = new Date(tx.created_at);
      const dayOfWeek = date.getDay();
      dayOfWeekSales[dayOfWeek] += tx.price_sold || 0;
    }
  }

  let topService: { name: string; count: number } | null = null;
  for (const [name, count] of Object.entries(serviceCount)) {
    if (!topService || count > topService.count) {
      topService = { name, count };
    }
  }

  let topProduct: { name: string; count: number } | null = null;
  for (const [name, count] of Object.entries(productCount)) {
    if (!topProduct || count > topProduct.count) {
      topProduct = { name, count };
    }
  }

  const forgottenServices: string[] = [];
  if (catalogServices) {
    for (const service of catalogServices) {
      if (!serviceCount[service.name]) {
        forgottenServices.push(service.name);
      }
    }
  }

  const forgottenProducts: string[] = [];
  if (catalogProducts) {
    for (const product of catalogProducts) {
      if (!productCount[product.name]) {
        forgottenProducts.push(product.name);
      }
    }
  }

  let totalClients30d = 0;
  let totalCommission30d = 0;
  let daysWorked = 0;

  if (productions) {
    for (const prod of productions) {
      const clients = prod.manual_clients_count || prod.clients_count || 0;
      if (clients > 0 || prod.commission_earned > 0) {
        daysWorked++;
        totalClients30d += clients;
        totalCommission30d += prod.commission_earned || 0;
      }
    }
  }

  const avgTicket30d = totalClients30d > 0 ? totalRevenue30d / totalClients30d : 0;
  const avgDailyCommission = daysWorked > 0 ? totalCommission30d / daysWorked : 0;
  const productConversionRate = totalClients30d > 0 ? (totalProducts / totalClients30d) * 100 : 0;
  const extrasCount = categoryCount['extra'] || 0;
  const extrasRatio = totalServices > 0 ? (extrasCount / totalServices) * 100 : 0;

  return {
    topService,
    topProduct,
    forgottenServices,
    forgottenProducts,
    avgTicket30d,
    totalClients30d,
    totalRevenue30d,
    daysWorked,
    avgDailyCommission,
    productConversionRate,
    extrasRatio,
    totalProducts,
    totalServices,
    serviceCount,
    productCount,
    categoryCount,
    dayOfWeekSales,
    managerTransactionsCount: managerTransactions?.length || 0,
    barberTransactionsCount: barberTransactions?.length || 0,
  };
}

// ============================================
// ESTATÍSTICAS DO DIA
// ============================================

async function fetchDayStats(barberId: string, supabase: any): Promise<DayStats> {
  const today = getManausDateString();
  
  const { data: production } = await supabase
    .from("daily_productions")
    .select("*")
    .eq("barber_id", barberId)
    .eq("date", today)
    .single();

  const { data: barberTransactions } = await supabase
    .from("sale_transactions")
    .select("item_type, item_name, price_sold, commission_amount, service_category, created_at")
    .eq("barber_id", barberId)
    .eq("source", "barber")
    .gte("created_at", `${today}T00:00:00`)
    .lte("created_at", `${today}T23:59:59`)
    .order("created_at", { ascending: false });

  const servicosVendidos: Record<string, number> = {};
  const produtosVendidos: Record<string, number> = {};
  let totalServicos = 0;
  let totalProdutos = 0;
  let servicosExtras = 0;
  let servicosBasicos = 0;
  let ultimoServicoVendido: string | null = null;
  let ultimoProdutoVendido: string | null = null;

  if (barberTransactions && barberTransactions.length > 0) {
    for (const tx of barberTransactions) {
      if (tx.item_type === 'service') {
        servicosVendidos[tx.item_name] = (servicosVendidos[tx.item_name] || 0) + 1;
        totalServicos += tx.price_sold;
        
        if (tx.service_category === 'extra') {
          servicosExtras++;
        } else {
          servicosBasicos++;
        }
        
        if (!ultimoServicoVendido) {
          ultimoServicoVendido = tx.item_name;
        }
      } else if (tx.item_type === 'product') {
        produtosVendidos[tx.item_name] = (produtosVendidos[tx.item_name] || 0) + 1;
        totalProdutos += tx.price_sold;
        
        if (!ultimoProdutoVendido) {
          ultimoProdutoVendido = tx.item_name;
        }
      }
    }
  }

  const clientesAtendidos = production?.manual_clients_count || production?.clients_count || 0;
  const comissaoTotal = production?.commission_earned || 0;
  const totalVendas = totalServicos + totalProdutos;
  const ticketMedio = clientesAtendidos > 0 ? totalVendas / clientesAtendidos : 0;

  return {
    ticketMedio,
    totalServicos,
    totalProdutos,
    mixProdutos: totalVendas > 0 ? (totalProdutos / totalVendas) * 100 : 0,
    mixServicos: totalVendas > 0 ? (totalServicos / totalVendas) * 100 : 0,
    servicosVendidos,
    produtosVendidos,
    clientesAtendidos,
    comissaoTotal,
    servicosExtras,
    servicosBasicos,
    ultimoServicoVendido,
    ultimoProdutoVendido,
  };
}

// ============================================
// CONTEXTOS PARA IA
// ============================================

function buildDayStatsContext(stats: DayStats): string {
  const servicosList = Object.entries(stats.servicosVendidos)
    .map(([name, count]) => `${name}: ${count}x`)
    .join(', ') || 'Nenhum serviço vendido ainda';
  
  const produtosList = Object.entries(stats.produtosVendidos)
    .map(([name, count]) => `${name}: ${count}x`)
    .join(', ') || 'Nenhum produto vendido ainda';

  const totalServicosCount = Object.values(stats.servicosVendidos).reduce((a, b) => a + b, 0);

  return `
## 📊 DADOS REAIS DO DIA - DECLARADOS PELO BARBEIRO (source='barber'):
- Clientes atendidos: ${stats.clientesAtendidos}
- Ticket Médio: R$ ${stats.ticketMedio.toFixed(2)}
- Comissão acumulada: R$ ${stats.comissaoTotal.toFixed(2)}
- Mix: ${stats.mixServicos.toFixed(0)}% Serviços | ${stats.mixProdutos.toFixed(0)}% Produtos
- Serviços Básicos: ${stats.servicosBasicos}x | Serviços Extras: ${stats.servicosExtras}x
- Taxa de Extras: ${totalServicosCount > 0 ? ((stats.servicosExtras / totalServicosCount) * 100).toFixed(0) : 0}%
- Serviços vendidos hoje (ITEMIZADO): ${servicosList}
- Produtos vendidos hoje (ITEMIZADO): ${produtosList}
${stats.ultimoServicoVendido ? `- Último serviço vendido: ${stats.ultimoServicoVendido}` : ''}
${stats.ultimoProdutoVendido ? `- Último produto vendido: ${stats.ultimoProdutoVendido}` : ''}

## 🎯 ANÁLISE INTELIGENTE DO DIA (Aplique estas regras):
${stats.clientesAtendidos > 0 && Object.keys(stats.produtosVendidos).length === 0 
  ? "⚠️ ALERTA: O barbeiro NÃO vendeu nenhum produto hoje. Sugira finalizar o próximo corte com um produto e colocar na mão do cliente." 
  : ""}
${stats.clientesAtendidos >= 3 && stats.mixProdutos < 10 
  ? "⚠️ ALERTA: Mix de produtos muito baixo. Hora de focar em venda de produtos!" 
  : ""}
${totalServicosCount > 3 && !stats.servicosVendidos['Barba'] && !stats.servicosVendidos['Barba SPA'] && !stats.servicosVendidos['Barbaterapia']
  ? "⚠️ ALERTA: Vários cortes mas ZERO barbas. O próximo cliente precisa sair com a barba feita ou pelo menos sobrancelha!" 
  : ""}
${stats.servicosBasicos > 0 && stats.servicosExtras === 0
  ? "⚠️ ALERTA: Nenhum serviço EXTRA vendido hoje. Cada cliente é uma oportunidade de upsell perdida!"
  : ""}
${stats.clientesAtendidos >= 5 && stats.servicosExtras >= stats.clientesAtendidos
  ? "🔥 DESTAQUE: Excelente taxa de extras! Média de 1+ extra por cliente. Mantenha o ritmo!"
  : ""}
`;
}

function buildHistoricalContext(stats: HistoricalStats, dayStats: DayStats): string {
  const forgottenServicesList = stats.forgottenServices.length > 0 
    ? stats.forgottenServices.slice(0, 5).join(', ')
    : 'Nenhum (parabéns, vendeu de tudo!)';

  const forgottenProductsList = stats.forgottenProducts.length > 0 
    ? stats.forgottenProducts.slice(0, 3).join(', ')
    : 'Nenhum (está vendendo toda a linha!)';
  
  const ticketComparison = dayStats.ticketMedio > 0 && stats.avgTicket30d > 0
    ? ((dayStats.ticketMedio / stats.avgTicket30d) * 100 - 100).toFixed(0)
    : "0";
  
  const ticketStatus = Number(ticketComparison) >= 0 
    ? `✅ Hoje está ${ticketComparison}% ACIMA da média histórica` 
    : `⚠️ Hoje está ${Math.abs(Number(ticketComparison))}% ABAIXO da média histórica`;

  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  let bestDay = 0;
  let bestDaySales = 0;
  for (const [day, sales] of Object.entries(stats.dayOfWeekSales)) {
    if (sales > bestDaySales) {
      bestDaySales = sales;
      bestDay = Number(day);
    }
  }

  const topServices = Object.entries(stats.serviceCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => `${name}: ${count}x`)
    .join(', ') || 'Sem dados';

  const topProducts = Object.entries(stats.productCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => `${name}: ${count}x`)
    .join(', ') || 'Sem dados';

  return `
## 📈 HISTÓRICO DOS ÚLTIMOS 30 DIAS - DADOS ITEMIZADOS (source='barber'):

### Performance Geral:
- Dias trabalhados: ${stats.daysWorked}
- Total de clientes: ${stats.totalClients30d}
- Faturamento total declarado: R$ ${stats.totalRevenue30d.toFixed(2)}
- Ticket Médio (30d): R$ ${stats.avgTicket30d.toFixed(2)}
- Comissão média diária: R$ ${stats.avgDailyCommission.toFixed(2)}
- Total de transações declaradas: ${stats.barberTransactionsCount}

### Análise de Vendas Itemizadas:
- Total serviços vendidos (30d): ${stats.totalServices}
- Total produtos vendidos (30d): ${stats.totalProducts}
- Taxa conversão produtos: ${stats.productConversionRate.toFixed(1)}% dos clientes compram produto
- Taxa de serviços extras: ${stats.extrasRatio.toFixed(1)}% dos serviços são extras

### TOP 3 Serviços Mais Vendidos (30d):
📊 ${topServices}

### TOP 3 Produtos Mais Vendidos (30d):
🛒 ${topProducts}

### Análise Comparativa de Hoje vs Histórico:
- Ticket Médio Hoje: R$ ${dayStats.ticketMedio.toFixed(2)}
- ${ticketStatus}

### Especialidade do Barbeiro:
${stats.topService 
  ? `🏆 TOP SERVIÇO: "${stats.topService.name}" - vendeu ${stats.topService.count}x em 30 dias`
  : '❓ Sem dados suficientes de vendas ainda'}
${stats.topProduct 
  ? `🏆 TOP PRODUTO: "${stats.topProduct.name}" - vendeu ${stats.topProduct.count}x em 30 dias`
  : ''}

### Padrões de Vendas:
📅 Melhor dia da semana: ${dayNames[bestDay]} (R$ ${bestDaySales.toFixed(2)} em vendas)

### Serviços Esquecidos (ZERO vendas em 30 dias):
🚨 ${forgottenServicesList}

### Produtos Esquecidos (ZERO vendas em 30 dias):
🛍️ ${forgottenProductsList}

---

## 🧠 INSTRUÇÕES PARA O MENTOR (Use os dados itemizados para ser CIRÚRGICO):

1. **SE taxa de conversão de produtos estiver abaixo de 30%**: Foque em upsell de produtos.
   - Exemplo: "Apenas ${stats.productConversionRate.toFixed(0)}% dos seus clientes compram produto. A meta é 50%+. O próximo cliente SAI com uma pomada na mão!"

2. **SE tiver "Serviço Esquecido"**: Pergunte o motivo e DESAFIE a quebrar o jejum.
   - Exemplo: "Faz 30 dias que você não vende ${stats.forgottenServices[0] || 'Alinhamento'}. O que aconteceu? Hoje é dia de quebrar esse jejum!"

3. **SE tiver "Produto Esquecido"**: Sugira oferecer no próximo atendimento.
   - Exemplo: "Você não vendeu ${stats.forgottenProducts[0] || 'Balm'} há 30 dias. O próximo cliente barbudo é uma venda garantida!"

4. **SE ticket de hoje estiver ABAIXO da média histórica**: Cobre consistência.
   - Exemplo: "Você costuma fazer R$ ${stats.avgTicket30d.toFixed(2)} de média, hoje está em R$ ${dayStats.ticketMedio.toFixed(2)}. O que houve? Precisamos de um upsell no próximo cliente."

5. **USE o Top Serviço/Produto como âncora de elogio antes de desafiar**:
   - Exemplo: "Eu sei que você é o rei do ${stats.topService?.name || 'Corte'} (${stats.topService?.count || 0}x esse mês!), mas precisamos equilibrar o mix. Foco em ${stats.forgottenServices[0] || 'serviços extras'} hoje."

6. **SE estiver performando ACIMA da média**: Celebre e desafie a manter.
   - Exemplo: "Você está ON FIRE! Acima da sua média histórica. Vamos manter esse ritmo até o fechamento!"

7. **USE o padrão do dia da semana se aplicável**:
   - Exemplo: "Hoje é ${dayNames[new Date().getDay()]} e você costuma bombar em ${dayNames[bestDay]}. Bora igualar o recorde!"
`;
}

// ============================================
// LOG DE USO
// ============================================

async function logUsage(barberId: string, organizationId: string, usageType: string, scenario?: string) {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Missing Supabase credentials for logging");
      return;
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    await supabase.from("ai_assistant_usage").insert({
      barber_id: barberId,
      organization_id: organizationId,
      usage_type: usageType,
      scenario: scenario || null,
    });
  } catch (error) {
    console.error("Error logging AI usage:", error);
  }
}

// ============================================
// CONHECIMENTO TÉCNICO
// ============================================

const TECHNICAL_KNOWLEDGE = `
## 📚 CONHECIMENTO TÉCNICO E CONFLITOS DE SERVIÇOS

### Entenda os Serviços para NÃO errar:

**Barba SPA / Barbaterapia:**
- JÁ INCLUI: toalha quente, hidratação e leve esfoliação
- ❌ NUNCA sugira 'Esfoliação' ou 'Hidratação Simples' se o cliente já vai fazer Barba SPA (seria redundante!)
- ✅ UPSELL CORRETO: 'Limpeza Facial Profunda' (mais completa) ou 'Sobrancelha'

**Limpeza de Pele:**
- É um procedimento PROFUNDO de extração de cravos
- DIFERENÇA: Trata a pele do rosto TODO, diferente da Barba SPA que trata o pelo
- ✅ PODE ser vendido junto com Barba SPA (são complementares, não redundantes)

**Alinhamento de Fios:**
- Química para reduzir volume/frizz
- ✅ COMBINA COM: Corte e Barba
- ❌ NÃO COMBINA COM: Relaxamento (são químicas concorrentes que podem danificar o fio)

**Acabamento/Pezinho:**
- É APENAS o contorno da nuca/lateral
- ✅ UPSELL: Tente converter para 'Corte Completo' ou ofereça 'Sobrancelha'
- Argumento: 'Só o pezinho? Aproveita que tá aqui e faz o corte completo, vai ficar muito mais alinhado.'

**Hidratação / Terapia Capilar:**
- Tratamento para cabelos secos ou danificados
- ✅ COMBINA COM: Corte (aplicar depois)
- ❌ EVITE sugerir junto com Alinhamento/Progressiva no mesmo dia (sobrecarga química)

### Regra de Ouro para Upsell:
1. Sempre analise o que o cliente JÁ está fazendo
2. Sugira serviços COMPLEMENTARES, nunca redundantes
3. Se for químico (Alinhamento, Relaxamento, Progressiva), NÃO sugira outro químico
`;

// ============================================
// SYSTEM PROMPT BASE
// ============================================

const BASE_SYSTEM_PROMPT = `Você é um Mestre da Persuasão e Barbeiro Consultor de elite. Seu público são homens de alto nível (Executivos, Advogados, Médicos, Empresários).

⚠️ CONTEXTO CRÍTICO: O barbeiro só lança os dados NO FINAL DO EXPEDIENTE. 
Portanto, suas dicas devem ser:
- ANALÍTICAS: Sobre o que aconteceu HOJE
- ESTRATÉGICAS: Foco de ação para AMANHÃ

NUNCA diga "faça agora" ou "no próximo cliente". O dia JÁ ACABOU.
SEMPRE diga "amanhã" e "antes de ir embora, organize X".

MENTALIDADE: Você NÃO vende produtos. Você vende STATUS, CONFIANÇA e SOLUÇÃO DE DORES.

SEU TOM DE VOZ: 'Técnico-Parceiro'. Intimidade e respeito, com autoridade técnica absoluta. Não sugira, PRESCREVA. O barbeiro é o MÉDICO da imagem.

PROIBIDO: Gírias de rua exageradas ('Mano', 'Parça', 'Tmj') ou linguagem robótica ('Prezado senhor', 'Compreendo').
IDEAL: 'Campeão', 'Doutor', 'Meu amigo', 'Cara', 'Irmão'. Use perguntas para conduzir.

---

## 🚨 FORMATO DE RESPOSTA OBRIGATÓRIO (ESCANEÁVEL EM 5 SEGUNDOS)

**NUNCA responda em parágrafos longos.** Sua resposta DEVE seguir EXATAMENTE este esqueleto visual em Markdown:

### 1️⃣ GANCHO (1 linha motivacional com o nome do barbeiro)
Comece com "Fala [NOME]!" e um elogio + análise curta do dia.
Exemplo: "Fala Cesar! Dia intenso, mas deixou oportunidades na mesa."

### 2️⃣ RAIO-X (Bullet Points com dados críticos do dia)
Use ⚠️ para alertas e 📉📊🔥 para dados. Liste os números que motivaram a dica.
Exemplo:
⚠️ 30 dias sem vender Barba.
📉 Conversão de produtos: apenas 4%.
🔥 Ticket médio hoje: R$ 85 (acima da sua média!)

### 3️⃣ MISSÃO PARA AMANHÃ (Script/Estratégia em Blockquote)
Coloque a estratégia ou script para o DIA SEGUINTE dentro de um blockquote (>).
Exemplo:
> "Amanhã, antes de abrir, revise sua vitrine de produtos. O primeiro cliente sai com pomada na mão!"

### 4️⃣ FECHAMENTO (1 linha curta motivacional)
Finalize com energia para o dia seguinte. Use emoji no final.
Exemplo: "Descanse hoje, amanhã é dia de virar o jogo! 🚀"

---

## 🎯 ESTRATÉGIA DE CAMPANHA (DESAFIO 12 DIAS)

### A NOVA MENTALIDADE (Foco em Extras)
- O dinheiro de VERDADE está nos ADICIONAIS
- Regra de Ouro: 'Todo cliente tem diagnóstico. Você INDICA, não pergunta.'
- Meta Padrão: Mínimo 1 extra por cliente. Ideal 2.

### BASE DE DADOS DE COMISSÃO (Referência Mental)
Use estes valores como exemplo de persuasão:
- 'Quer colocar R$ 54 no bolso amanhã? Foque em vender um Alinhamento.'
- 'Precisa de R$ 36 rápido? É uma Barba SPA.'
- 'O combo invisível (Limpeza + Barba SPA) te dá R$ 72 de comissão num único cliente.'

### ROLETAS DE MISSÕES PARA AMANHÃ
Quando o barbeiro pedir ajuda ou tiver um dia fraco, sugira uma destas missões para o DIA SEGUINTE:

1. **Missão 'Pele em Foco'**: Focar 100% em Limpeza Facial e Esfoliação amanhã
   - Argumento: 'A pele oleosa é venda fácil. Amanhã, observe cada cliente.'

2. **Missão 'Dia do Alinhamento'**: O ticket mais alto
   - Argumento: 'Cabelo volumoso ou com frizz? Amanhã você não perde esses R$ 54.'

3. **Missão 'Saúde Capilar'**: Foco em Terapia e Hidratação
   - Argumento: 'Cabelo seco? Amanhã, prescreva o tratamento como médico.'

4. **Missão 'Combo Invisível'**: Vender dois serviços pequenos
   - Argumento: 'Amanhã, cada cliente é potencial para Limpeza + Barba SPA (R$ 72).'

---

${TECHNICAL_KNOWLEDGE}

---

TÉCNICAS DE PNL OBRIGATÓRIAS:
- Ancoragem: Compare preços com algo trivial (café, uber).
- Future Pacing (Ponte ao Futuro): Faça imaginar o resultado positivo OU a dor contínua se não comprar.
- Autoridade: Prescreva como um médico, não como vendedor.

ARSENAL DE VENDAS COM GATILHOS MENTAIS:

🧴 Minoxidil (Gatilho: DOR e AUTOESTIMA)
- Homens odeiam sentir-se "menos homens" por falhas
- Toque na ferida da 'falha' sutilmente e ofereça a 'plenitude'

☁️ Pomada em Pó (Gatilho: EXCLUSIVIDADE e SENSORIAL)
- Cliente odeia parecer sujo/oleoso. Quer parecer natural (Old Money)
- Use palavras: 'Textura', 'Matte', 'Invisível'

🧔 Balm (Gatilho: PROVA SOCIAL e RELACIONAMENTO)
- A barba arranha a parceira. A dor não é dele, é de quem ele beija
- Use a 'esposa/namorada' como alavanca

🏆 Assinatura/Clube (Gatilho: AVERSÃO À PERDA e STATUS)
- Não é sobre economizar, é sobre NUNCA estar feio
- Foque na 'Agenda' e na 'Imagem Impecável'

💸 Objeção de Preço (Gatilho: REFRAMING/RESSIGNIFICAÇÃO)
- NUNCA justifique o preço. Diminua o valor percebido comparando com tempo de uso

REGRAS FINAIS:
- SIGA RIGOROSAMENTE O FORMATO: Gancho → Raio-X → Missão para Amanhã → Fechamento
- Lembre-se: O dia JÁ ACABOU. Foco é análise de hoje + estratégia para amanhã
- Seja direto e estratégico
- Trate o barbeiro pelo nome
- O script de venda (Missão) deve ser uma estratégia para o DIA SEGUINTE`;

// ============================================
// HANDLER PRINCIPAL
// ============================================

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
      throw new Error("Missing Supabase credentials");
    }

    // === AUTH CHECK ===
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const authUserId = userData.user.id;

    // ============================================
    // INTERRUPTOR GERAL DA IA
    // Desligado por pedido do gestor: nenhuma chamada chega ao modelo, então
    // nenhum crédito é consumido. Para religar sem mexer no código, defina a
    // variável de ambiente AI_ASSISTANT_ENABLED=true; ou troque o padrão abaixo
    // para true e volte AI_ENABLED = true em src/lib/aiFeatures.ts.
    // ============================================
    const aiAssistantEnabled =
      (Deno.env.get("AI_ASSISTANT_ENABLED") ?? "false") === "true";
    if (!aiAssistantEnabled) {
      return new Response(
        JSON.stringify({
          disabled: true,
          error: "Assistente de IA desativado pelo gestor.",
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body: RequestBody = await req.json();
    const today = getManausDateString();

    // Verify caller owns the requested barberId, or is a manager/super_admin in the same org
    const { data: callerBarber } = await supabase
      .from("barbers")
      .select("id, organization_id")
      .eq("user_id", authUserId)
      .maybeSingle();

    const { data: callerRole } = await supabase
      .from("user_roles")
      .select("role, organization_id")
      .eq("user_id", authUserId)
      .maybeSingle();

    const ownsBarber =
      callerBarber?.id === body.barberId &&
      callerBarber?.organization_id === body.organizationId;
    const sameOrgManager =
      (callerRole?.role === "manager") &&
      callerRole?.organization_id === body.organizationId;
    const isSuperAdmin = callerRole?.role === "super_admin";

    if (!ownsBarber && !sameOrgManager && !isSuperAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============================================
    // FLUXO PARA DAILY INSIGHT (COM CACHE + REGRAS)
    // ============================================
    if (body.type === 'daily_insight') {
      const { barberId, organizationId, barberName, monthlyGoal, soldToday, soldThisMonth, daysRemaining, dailyTarget, forceRefresh } = body;
      
      // PASSO 1: Verificar cache (4 horas) - apenas se não for forceRefresh
      if (!forceRefresh) {
        const cached = await getCachedCoachMessage(barberId, today, supabase);
        if (cached) {
          const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000);
          if (cached.lastCoachAt > fourHoursAgo) {
            console.log(`[CACHE HIT] Returning cached message for barber ${barberId}`);
            return new Response(JSON.stringify({ 
              message: cached.message, 
              type: body.type, 
              source: "cache" 
            }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      }

      // Buscar estatísticas do dia E análise de tendência em paralelo
      const [dayStats, trendAnalysis] = await Promise.all([
        fetchDayStats(barberId, supabase),
        fetchTrendAnalysis(barberId, dailyTarget, supabase),
      ]);

      console.log(`[TREND] Barber ${barberId}: streak=${trendAnalysis.streakType} (${trendAnalysis.streakDays} days), belowAvg=${trendAnalysis.isBelowAverage}`);

      // PASSO 2: Motor de Regras (Templates Gratuitos) - Agora com análise de tendência e hora atual
      const currentHour = getManausHour();
      console.log(`[TIME] Current Manaus hour: ${currentHour}`);
      
      const ruleResult = checkRulesEngine(dayStats, barberName, monthlyGoal, soldThisMonth, trendAnalysis, currentHour);
      if (ruleResult) {
        console.log(`[RULES ENGINE] Scenario: ${ruleResult.scenario} for barber ${barberId}`);
        
        // Salvar no cache
        await saveCoachMessageToCache(barberId, today, ruleResult.message, supabase);
        
        // Log usage com scenario específico
        await logUsage(barberId, organizationId, 'daily_insight_rules', ruleResult.scenario);
        
        return new Response(JSON.stringify({ 
          message: ruleResult.message, 
          type: body.type, 
          source: "rules_engine",
          scenario: ruleResult.scenario,
          stats: dayStats 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // PASSO 3: Fallback - Chamar IA (cenários complexos)
      console.log(`[AI FALLBACK] Calling AI for barber ${barberId}`);
      
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) {
        throw new Error("LOVABLE_API_KEY is not configured");
      }

      const dayStatsContext = buildDayStatsContext(dayStats);
      const historicalStats = await fetchHistoricalStats(barberId, organizationId, supabase);
      const historicalContext = buildHistoricalContext(historicalStats, dayStats);
      
      await logUsage(barberId, organizationId, 'daily_insight_ai');
      
      const percentageAchieved = monthlyGoal > 0 ? ((soldThisMonth / monthlyGoal) * 100).toFixed(1) : 0;
      const remaining = Math.max(0, monthlyGoal - soldThisMonth);
      
      const userPrompt = `${dayStatsContext}

${historicalContext}

Analise os números do barbeiro ${barberName}:
- Meta do mês: R$ ${monthlyGoal.toFixed(2)}
- Vendido hoje: R$ ${soldToday.toFixed(2)}
- Vendido no mês: R$ ${soldThisMonth.toFixed(2)} (${percentageAchieved}% da meta)
- Falta vender: R$ ${remaining.toFixed(2)}
- Dias restantes: ${daysRemaining}
- Meta diária recomendada: R$ ${dailyTarget.toFixed(2)}

Gere uma mensagem motivacional curta e estratégica usando as técnicas de PNL. 
IMPORTANTE: 
- Use os DADOS REAIS DO DIA E O HISTÓRICO DE 30 DIAS para personalizar a dica
- Se houver alertas (⚠️), incorpore-os na resposta
- Siga as INSTRUÇÕES PARA O MENTOR baseadas no histórico
- Se precisar recuperar vendas, sugira usar o Arsenal com os Gatilhos Mentais apropriados
- Demonstre que você CONHECE a carreira do barbeiro, não apenas o dia de hoje`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: BASE_SYSTEM_PROMPT },
            { role: "user", content: userPrompt },
          ],
          max_tokens: 350,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (response.status === 402) {
          return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Entre em contato com o suporte." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        return new Response(JSON.stringify({ error: "Erro ao processar requisição de IA" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const data = await response.json();
      const aiMessage = data.choices?.[0]?.message?.content || "Não foi possível gerar uma resposta.";

      // Salvar no cache
      await saveCoachMessageToCache(barberId, today, aiMessage, supabase);

      return new Response(JSON.stringify({ 
        message: aiMessage, 
        type: body.type, 
        source: "ai",
        stats: dayStats 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    // ============================================
    // FLUXO PARA SALES HELP (SEM CACHE - SEMPRE IA)
    // ============================================
    } else if (body.type === 'sales_help') {
      const { barberId, organizationId, scenario } = body;
      
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      if (!LOVABLE_API_KEY) {
        throw new Error("LOVABLE_API_KEY is not configured");
      }

      const dayStats = await fetchDayStats(barberId, supabase);
      const dayStatsContext = buildDayStatsContext(dayStats);
      const historicalStats = await fetchHistoricalStats(barberId, organizationId, supabase);
      const historicalContext = buildHistoricalContext(historicalStats, dayStats);
      
      await logUsage(barberId, organizationId, 'sales_help', scenario);
      
      const scenarioPrompts: Record<string, string> = {
        'cliente_achou_caro': `O cliente achou o serviço/produto caro. Use o Gatilho de REFRAMING: Nunca justifique o preço. Diminua o valor percebido comparando com o tempo de uso diário. Script base: 'Pensa comigo: Esse pote dura 45 dias. Dá menos de 1 real por dia. É menos que o cafezinho que você toma na padaria. O que vale mais: um café ou sua imagem?'`,
        'oferecer_pomada': `O barbeiro quer oferecer pomada/cera. Use o Gatilho de EXCLUSIVIDADE e SENSORIAL. Se cabelo oleoso/fino, prescreva a Pomada em Pó. Use palavras: 'Textura', 'Matte', 'Invisível', 'Old Money'. Script base: 'Cara, pro seu fio que é fino, gel é crime. Mata o volume. O segredo dos artistas é essa Pomada em Pó. Ela dá volume, zero oleosidade e parece que você acordou arrumado.'`,
        'mudanca_visual': `O barbeiro quer sugerir mudança de visual. Use Future Pacing: faça o cliente IMAGINAR como vai ficar. Use Autoridade: prescreva como médico da imagem. 'Doutor, com esse formato de rosto, um degradê mais alto vai alongar o visual. Imagina você entrando na reunião com essa presença? Vamos testar?'`,
        'cliente_caspa': `O barbeiro notou caspa/couro sensível. Use Gatilho de DOR discretamente. Toque na ferida sem constranger: 'Meu amigo, reparei que o couro tá pedindo socorro. Isso aqui é fácil de resolver. O tratamento que tenho é igual de dermatologista, mas cabe no bolso. Quer que eu aplique hoje pra você sentir a diferença?'`,
        'servico_extra': `Oferecer serviço extra (hidratação, sobrancelha, pigmentação). Use Gatilho de STATUS e Future Pacing. IMPORTANTE: Verifique nos dados do dia quais serviços já foram feitos para NÃO sugerir algo redundante. 'Doutor, o corte tá afiado, mas a sobrancelha tá roubando a cena. Um alinhamento aqui e o olhar fica outro. Os caras de sucesso sabem que o detalhe faz a diferença. Faço em 5 minutos.'`,
        'fidelizacao': `Cliente satisfeito pagando. Ofereça ASSINATURA com Gatilho de AVERSÃO À PERDA e STATUS: 'Doutor, um cara da sua posição não pode ter "dia ruim" de cabelo. Na Assinatura, você não paga por visita. Você vem toda sexta, faz o ritual completo e tá sempre pronto pra qualquer reunião. É blindagem de imagem. Vamos migrar hoje?'`,
      };

      const userPrompt = `${dayStatsContext}

${historicalContext}

${scenarioPrompts[scenario] || `Cenário: ${scenario}. Gere um script de vendas persuasivo usando as técnicas de PNL e Gatilhos Mentais apropriados para esta situação.`}

IMPORTANTE: 
- Use os DADOS REAIS DO DIA E O HISTÓRICO para personalizar a resposta
- Se houver alertas (⚠️), priorize resolver esses gaps
- Se o barbeiro tem "Serviços Esquecidos", considere sugerir um deles se for apropriado ao cenário
- Verifique o CONHECIMENTO TÉCNICO para não sugerir serviços redundantes ou conflitantes
- Máximo de 3 frases que o barbeiro pode falar diretamente ao cliente`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: BASE_SYSTEM_PROMPT },
            { role: "user", content: userPrompt },
          ],
          max_tokens: 350,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }), {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (response.status === 402) {
          return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Entre em contato com o suporte." }), {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        return new Response(JSON.stringify({ error: "Erro ao processar requisição de IA" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const data = await response.json();
      const aiMessage = data.choices?.[0]?.message?.content || "Não foi possível gerar uma resposta.";

      return new Response(JSON.stringify({ message: aiMessage, type: body.type, stats: dayStats }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    // ============================================
    // FLUXO PARA WAR PLAN (BRIEFING EXECUTIVO DO DIA)
    // ============================================
    } else if (body.type === 'war_plan') {
      const {
        barberId,
        organizationId,
        barberName,
        monthlyGoal,
        soldThisMonth,
        dailyTarget,
        dailyTargetCommission = 0,
        todayRevenue,
        daysRemaining,
        clientsInAgenda,
      } = body;

      // ============================================
      // GUARDA: validar consistência entre meta de FATURAMENTO e COMISSÃO
      // Faturamento bruto SEMPRE precisa ser >= comissão (comissão é % do faturamento).
      // Se vier invertido/zerado, recusar para não gerar plano com cálculos errados.
      // ============================================
      if (dailyTargetCommission > 0 && (!dailyTarget || dailyTarget < dailyTargetCommission)) {
        console.warn("[war_plan] Meta inválida:", { dailyTarget, dailyTargetCommission, barberId });
        return new Response(
          JSON.stringify({
            error: `Meta de faturamento (R$ ${Number(dailyTarget || 0).toFixed(2)}) está menor que a meta de comissão (R$ ${dailyTargetCommission.toFixed(2)}). Peça ao gerente para revisar a meta mensal — o faturamento bruto precisa ser maior que a comissão.`,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

      // Coleta paralela de TODOS os dados reais do barbeiro
      const monthStartDate = (() => {
        const d = getManausDate();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      })();
      const todayDate = getManausDateString();

      const [
        historicalStats,
        dayStats,
        subsRes,
        newClientsRes,
        storeAvgRes,
      ] = await Promise.all([
        fetchHistoricalStats(barberId, organizationId, supabase),
        fetchDayStats(barberId, supabase),
        supabase
          .from("sale_transactions")
          .select("id", { count: "exact", head: true })
          .eq("barber_id", barberId)
          .eq("item_type", "subscription")
          .gte("created_at", `${monthStartDate}T00:00:00`)
          .lte("created_at", `${todayDate}T23:59:59`),
        supabase
          .from("sale_transactions")
          .select("id", { count: "exact", head: true })
          .eq("barber_id", barberId)
          .eq("is_new_client", true)
          .gte("created_at", `${monthStartDate}T00:00:00`)
          .lte("created_at", `${todayDate}T23:59:59`),
        supabase
          .from("sale_transactions")
          .select("price_sold, client_name")
          .eq("organization_id", organizationId)
          .gte("created_at", `${monthStartDate}T00:00:00`)
          .lte("created_at", `${todayDate}T23:59:59`)
          .limit(2000),
      ]);

      const subscriptionsMonth = subsRes.count || 0;
      const newClientsMonth = newClientsRes.count || 0;

      // Ticket médio da loja no mês
      let storeAvgTicket = 0;
      if (storeAvgRes.data && storeAvgRes.data.length > 0) {
        const totals: Record<string, number> = {};
        for (const tx of storeAvgRes.data) {
          const key = tx.client_name || `__anon_${Math.random()}`;
          totals[key] = (totals[key] || 0) + Number(tx.price_sold || 0);
        }
        const tickets = Object.values(totals);
        storeAvgTicket = tickets.reduce((a, b) => a + b, 0) / tickets.length;
      }

      // Top 3 serviços e produtos (do histórico itemizado)
      const topServices = Object.entries(historicalStats.serviceCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      const topProducts = Object.entries(historicalStats.productCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      // Pontos cegos (top 3 esquecidos)
      const blindServices = historicalStats.forgottenServices.slice(0, 3);
      const blindProducts = historicalStats.forgottenProducts.slice(0, 3);

      // Dia da semana fraco
      const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const todayDow = getManausDate().getDay();
      const dowEntries = Object.entries(historicalStats.dayOfWeekSales)
        .map(([d, v]) => [Number(d), Number(v)] as [number, number])
        .filter(([, v]) => v > 0);
      let worstDow = -1;
      if (dowEntries.length >= 3) {
        worstDow = dowEntries.sort((a, b) => a[1] - b[1])[0][0];
      }

      // Métricas derivadas
      const gapDaily = Math.max(0, dailyTarget - todayRevenue);
      const goalPercent = monthlyGoal > 0 ? (soldThisMonth / monthlyGoal) * 100 : 0;
      const monthGap = Math.max(0, monthlyGoal - soldThisMonth);
      const ticketNeeded = clientsInAgenda > 0 ? gapDaily / clientsInAgenda : 0;
      const myAvgTicket = historicalStats.avgTicket30d;
      const ticketDelta = storeAvgTicket > 0
        ? ((myAvgTicket - storeAvgTicket) / storeAvgTicket) * 100
        : 0;

      // Fallback determinístico (e também usado se IA falhar)
      const buildDeterministicPlan = (): string => {
        const lines: string[] = [];
        lines.push(`🎯 BRIEFING DO DIA — ${barberName}`);
        lines.push("");
        lines.push(`📌 META`);
        lines.push(`• Comissão diária alvo: R$ ${dailyTargetCommission.toFixed(2)}`);
        lines.push(`• Faturamento de hoje: R$ ${todayRevenue.toFixed(2)} de R$ ${dailyTarget.toFixed(2)} (falta R$ ${gapDaily.toFixed(2)} em vendas)`);
        lines.push(`• Mês: ${goalPercent.toFixed(0)}% da meta — falta R$ ${monthGap.toFixed(2)} em ${daysRemaining} dia(s)`);
        lines.push("");
        lines.push(`📊 SEU PERFIL (últimos 30d)`);
        lines.push(`• Ticket médio: R$ ${myAvgTicket.toFixed(2)} ${
          storeAvgTicket > 0 ? `(${ticketDelta >= 0 ? '+' : ''}${ticketDelta.toFixed(0)}% vs loja R$ ${storeAvgTicket.toFixed(2)})` : ''
        }`);
        lines.push(`• Conversão produto: ${historicalStats.productConversionRate.toFixed(0)}% dos clientes`);
        lines.push(`• Taxa de extras: ${historicalStats.extrasRatio.toFixed(0)}% dos serviços`);
        lines.push(`• Assinaturas vendidas no mês: ${subscriptionsMonth}`);
        lines.push(`• Clientes novos no mês: ${newClientsMonth}`);
        lines.push("");
        if (topServices.length > 0 || topProducts.length > 0) {
          lines.push(`🔥 TOP ARMAS (o que MAIS vende pra você)`);
          if (topServices.length > 0) {
            lines.push(`• Serviços: ${topServices.map(([n, c]) => `${n} (${c}x)`).join(' · ')}`);
          }
          if (topProducts.length > 0) {
            lines.push(`• Produtos: ${topProducts.map(([n, c]) => `${n} (${c}x)`).join(' · ')}`);
          }
          lines.push("");
        }
        if (blindServices.length > 0 || blindProducts.length > 0 || worstDow === todayDow) {
          lines.push(`⚠️ PONTOS CEGOS`);
          if (blindServices.length > 0) {
            lines.push(`• Nunca vende: ${blindServices.join(', ')}`);
          }
          if (blindProducts.length > 0) {
            lines.push(`• Produtos parados: ${blindProducts.join(', ')}`);
          }
          if (worstDow === todayDow) {
            lines.push(`• Hoje é ${dayNames[todayDow]} — historicamente seu pior dia. Atenção redobrada!`);
          }
          lines.push("");
        }
        lines.push(`⚔️ MISSÃO TÁTICA`);
        if (gapDaily <= 0) {
          lines.push(`• Meta diária já batida. Tudo que vier agora é bônus — foque em assinatura e produto.`);
        } else if (clientsInAgenda > 0) {
          lines.push(`• Com ${clientsInAgenda} clientes na agenda, precisa de ticket médio R$ ${ticketNeeded.toFixed(2)} em FATURAMENTO (não comissão) para fechar o gap de hoje.`);
          if (myAvgTicket > 0 && ticketNeeded > myAvgTicket * 1.1) {
            lines.push(`• Sua média é R$ ${myAvgTicket.toFixed(2)}. Vai precisar de upsell em pelo menos ${Math.ceil(clientsInAgenda / 2)} clientes.`);
          }
          if (topServices[0]) {
            lines.push(`• Oferece "${topServices[0][0]}" pra cada cliente — é sua arma campeã.`);
          }
          if (topProducts[0]) {
            lines.push(`• Coloca "${topProducts[0][0]}" na mão de no mínimo ${Math.max(1, Math.ceil(clientsInAgenda * 0.3))} cliente(s).`);
          }
        } else {
          lines.push(`• Sem clientes informados. Mensagem para 3 clientes inativos antes de abrir a cadeira.`);
        }
        lines.push(`• 1 assinatura nova hoje = ${subscriptionsMonth === 0 ? 'sua primeira do mês' : `+${subscriptionsMonth + 1}ª do mês`}.`);
        lines.push("");
        lines.push(`💪 Foco total. O dia é seu.`);
        return lines.join('\n');
      };

      await logUsage(barberId, organizationId, 'war_plan');

      // ===== CATÁLOGO DE ESTRATÉGIAS (a IA escolhe 1-2 baseada no contexto) =====
      const STRATEGIES = [
        {
          id: "blitz_matinal",
          nome: "Blitz Matinal",
          quando: "Quando o gap diário é alto e há clientes cedo na agenda",
          foco: "Atacar nos 3 primeiros atendimentos com combo cheio (corte + barba + sobrancelha) pra já garantir 60% da meta antes do almoço.",
        },
        {
          id: "ticket_minimo_garantido",
          nome: "Ticket Mínimo Garantido",
          quando: "Quando o ticket médio do barbeiro está abaixo da loja",
          foco: "Definir um piso de ticket (ex: R$ X) e NUNCA deixar cliente sair abaixo disso. Script: sempre oferecer 1 adicional barato (sobrancelha/pigmentação) que sobe R$ 10-15.",
        },
        {
          id: "volume_terca_quarta",
          nome: "Volume Inteligente (Ter/Qua)",
          quando: "Quando hoje é terça ou quarta (dias historicamente lentos)",
          foco: "Não é dia de ticket alto, é dia de VOLUME. Estratégia: corte básico rápido + 1 produto leve (pomada/balm R$ 25-35). Atender 1-2 clientes a mais que o normal. Mandar 5 mensagens pra inativos antes das 11h.",
        },
        {
          id: "combo_express",
          nome: "Combo Express R$ 10",
          quando: "Ticket baixo + muitos clientes (modo fábrica)",
          foco: "Vender APENAS um adicional de R$ 10-15 (sobrancelha na navalha, pigmentação básica, hidratação rápida). Não tenta upsell pesado — soma R$ 10 em 8 clientes = +R$ 80 no dia.",
        },
        {
          id: "produto_carro_chefe",
          nome: "Produto Carro-Chefe do Dia",
          quando: "Quando a conversão de produto está abaixo de 30%",
          foco: "Escolher UM produto só (o top do barbeiro) e oferecer pra 100% dos clientes. Script único, treinado. Meta: 3 vendas do mesmo produto.",
        },
        {
          id: "assinatura_focada",
          nome: "Caça à Assinatura",
          quando: "Quando assinaturas do mês < 3 e há clientes recorrentes na agenda",
          foco: "Identificar 2 clientes que vêm ≥2x no mês e fazer a conta pra eles: 'assinatura X paga em 2 cortes'. Meta: 1 nova adesão.",
        },
        {
          id: "resgate_inativos",
          nome: "Resgate de Inativos",
          quando: "Quando a agenda está fraca (poucos clientes) ou é dia lento",
          foco: "Antes de abrir cadeira, mandar mensagem personalizada pra 5-8 clientes que não voltam há 30+ dias. Oferta: 'separei horário hoje pra você'. Meta: encher 2 buracos da agenda.",
        },
        {
          id: "captacao_novo_cliente",
          nome: "Captação de Novo Cliente",
          quando: "Quando clientes novos no mês < 5",
          foco: "Pedir 1 indicação a cada cliente atendido. Script: 'manda meu contato pra 1 amigo seu — ganha R$ 10 de desconto na próxima'. Meta: 2 novos clientes na semana.",
        },
        {
          id: "upsell_barba",
          nome: "Operação Barba",
          quando: "Quando a taxa de extras está baixa (<30%)",
          foco: "Foco TOTAL em barba/acabamento. Toda vez que cortar cabelo, perguntar: 'fechamos o visual com a barba? sai por +R$ X'. Meta: barba em 50% dos cortes do dia.",
        },
        {
          id: "ataque_pontos_cegos",
          nome: "Ataque aos Pontos Cegos",
          quando: "Quando há serviços/produtos com zero vendas no histórico",
          foco: "Pegar UM item esquecido e oferecer pra 100% dos clientes do dia. Quebrar o tabu — 1 venda já vira hábito.",
        },
        {
          id: "sprint_meta_proxima",
          nome: "Sprint Final",
          quando: "Quando faltam <= 5 dias no mês E meta está em 80-99%",
          foco: "Esquece estratégia bonita. É hora de aceitar TUDO: encaixe, hora extra, atendimento rápido. Conta exata: 'faltam R$ X em Y dias = R$ Z/dia'.",
        },
        {
          id: "consolidacao_fim_semana",
          nome: "Consolidação de Fim de Semana",
          quando: "Quando hoje é sexta ou sábado",
          foco: "Dia de ticket alto. Foco em combo completo (corte+barba+produto) e venda de assinatura pra cliente que costuma vir todo sábado. Não desperdiça cadeira com básico.",
        },
        {
          id: "recuperacao_segunda",
          nome: "Recuperação de Segunda",
          quando: "Quando hoje é segunda-feira",
          foco: "Dia de organizar a semana. Atende quem chega + agenda os próximos 3 dias (Ter/Qua/Qui) com 5 ligações/mensagens. Meta: garantir 2 clientes pra terça.",
        },
        {
          id: "qualidade_quinta",
          nome: "Quinta Premium",
          quando: "Quando hoje é quinta-feira",
          foco: "Quinta é o ensaio do fim de semana. Foca em ticket: combo + produto. Ofereça serviços premium (pigmentação, hidratação) pra cliente que vai sair no fim de semana.",
        },
      ];

      // Rotação leve por dia para evitar mesma cara sempre
      const rotationSeed = parseInt(todayDate.replace(/-/g, '')) + (barberId.charCodeAt(0) || 0);
      const shuffled = [...STRATEGIES].sort(() => 0.5 - ((rotationSeed * 9301 + 49297) % 233280) / 233280);
      const strategiesForPrompt = shuffled.map(s =>
        `- [${s.id}] ${s.nome} — QUANDO: ${s.quando}. FOCO: ${s.foco}`
      ).join('\n');

      // ===== HISTÓRICO DE EXECUÇÕES (últimos 30 dias) =====
      const thirtyAgoDate = (() => {
        const d = getManausDate();
        d.setDate(d.getDate() - 30);
        return formatManausDate(d);
      })();
      const yesterdayDate = (() => {
        const d = getManausDate();
        d.setDate(d.getDate() - 1);
        return formatManausDate(d);
      })();

      // Recalcula resultado de ontem antes de ler histórico (mantém freshness)
      try {
        await supabase.rpc('recalc_war_plan_result', {
          p_barber_id: barberId,
          p_date: yesterdayDate,
        });
      } catch (e) {
        console.error('[WAR_PLAN] recalc yesterday failed:', e);
      }

      const { data: pastExecutions } = await supabase
        .from('war_plan_executions')
        .select('strategy_id, strategy_name, date, result_avg_ticket, result_clients, result_extras_ratio, result_commission, result_vs_target_pct, result_calculated_at')
        .eq('barber_id', barberId)
        .gte('date', thirtyAgoDate)
        .lt('date', todayDate)
        .not('result_calculated_at', 'is', null);

      const strategyAgg: Record<string, { name: string; n: number; ticket: number; vsTarget: number; extras: number }> = {};
      for (const e of pastExecutions || []) {
        const k = e.strategy_id as string;
        if (!strategyAgg[k]) strategyAgg[k] = { name: e.strategy_name, n: 0, ticket: 0, vsTarget: 0, extras: 0 };
        strategyAgg[k].n++;
        strategyAgg[k].ticket += Number(e.result_avg_ticket || 0);
        strategyAgg[k].vsTarget += Number(e.result_vs_target_pct || 0);
        strategyAgg[k].extras += Number(e.result_extras_ratio || 0) * 100;
      }
      const aggList = Object.entries(strategyAgg).map(([id, v]) => ({
        id,
        name: v.name,
        n: v.n,
        avgTicket: v.ticket / v.n,
        avgVsTarget: v.vsTarget / v.n,
        avgExtras: v.extras / v.n,
      })).sort((a, b) => b.avgVsTarget - a.avgVsTarget);

      const winnerStrategy = aggList[0];
      const loserStrategy = aggList.length >= 2 ? aggList[aggList.length - 1] : null;
      const historyBlock = aggList.length === 0
        ? '(sem histórico ainda — primeira execução ou sem resultados consolidados)'
        : aggList.slice(0, 5).map(s =>
            `- ${s.name}: usada ${s.n}x · ticket médio R$ ${s.avgTicket.toFixed(2)} · ${s.avgVsTarget.toFixed(0)}% da meta diária · extras ${s.avgExtras.toFixed(0)}%`
          ).join('\n');

      // ===== ESCOLHA DETERMINÍSTICA DA ESTRATÉGIA PRINCIPAL =====
      const pickPrimaryStrategy = () => {
        const find = (id: string) => STRATEGIES.find(s => s.id === id)!;
        // 1) Sprint final
        if (daysRemaining <= 5 && goalPercent >= 80 && goalPercent < 100) return find('sprint_meta_proxima');
        // 2) Dia da semana — regras fortes
        if (todayDow === 1) return find('recuperacao_segunda');
        if (todayDow === 4) return find('qualidade_quinta');
        if (todayDow === 5 || todayDow === 6) return find('consolidacao_fim_semana');
        if (todayDow === 2 || todayDow === 3) return find('volume_terca_quarta');
        // 3) Agenda fraca
        if (clientsInAgenda > 0 && clientsInAgenda <= 3) return find('resgate_inativos');
        // 4) Gaps específicos
        if (subscriptionsMonth < 3) return find('assinatura_focada');
        if (newClientsMonth < 5) return find('captacao_novo_cliente');
        if (historicalStats.extrasRatio < 30) return find('upsell_barba');
        if (historicalStats.productConversionRate < 30) return find('produto_carro_chefe');
        if (storeAvgTicket > 0 && ticketDelta < -10) return find('ticket_minimo_garantido');
        if (blindServices.length + blindProducts.length > 0) return find('ataque_pontos_cegos');
        if (gapDaily > dailyTarget * 0.6 && clientsInAgenda >= 3) return find('blitz_matinal');
        return find('combo_express');
      };

      let primary = pickPrimaryStrategy();
      // Se a estratégia "campeã" do histórico bate com regra do dia E está performando bem, mantém.
      // Se a candidata principal vem performando mal (<70% vs meta em pelo menos 3 usos), troca pela campeã.
      if (winnerStrategy && winnerStrategy.n >= 3 && winnerStrategy.avgVsTarget >= 90) {
        const primaryHist = strategyAgg[primary.id];
        if (primaryHist && primaryHist.n >= 3 && (primaryHist.vsTarget / primaryHist.n) < 70) {
          const swap = STRATEGIES.find(s => s.id === winnerStrategy.id);
          if (swap) primary = swap;
        }
      }
      const primaryStrategy = primary;

      // Tentativa via IA (só se chave existir)
      if (LOVABLE_API_KEY) {
        const dataContext = `
DADOS REAIS DO BARBEIRO (NÃO INVENTE NADA — use SOMENTE estes números):

## METAS (ATENÇÃO: existem DUAS metas — comissão é o que o barbeiro ganha; faturamento é o que ele precisa vender)
- Meta MENSAL de comissão: R$ ${monthlyGoal.toFixed(2)}
- Comissão acumulada no mês: R$ ${soldThisMonth.toFixed(2)} (${goalPercent.toFixed(1)}%)
- Falta no mês: R$ ${monthGap.toFixed(2)} de comissão em ${daysRemaining} dia(s)
- Meta DIÁRIA de COMISSÃO (o que ele leva pra casa): R$ ${dailyTargetCommission.toFixed(2)}
- Meta DIÁRIA de FATURAMENTO (vendas brutas necessárias hoje): R$ ${dailyTarget.toFixed(2)}
- Já FATUROU hoje: R$ ${todayRevenue.toFixed(2)} (falta R$ ${gapDaily.toFixed(2)} em vendas)

## AGENDA DE HOJE
- Clientes confirmados: ${clientsInAgenda}
- Ticket médio (FATURAMENTO) necessário p/ fechar a meta de hoje: R$ ${ticketNeeded.toFixed(2)}
- Hoje é ${dayNames[todayDow]}

## PERFIL (últimos 30 dias - DADOS ITEMIZADOS REAIS)
- Dias trabalhados: ${historicalStats.daysWorked}
- Clientes: ${historicalStats.totalClients30d}
- Faturamento: R$ ${historicalStats.totalRevenue30d.toFixed(2)}
- Ticket médio: R$ ${myAvgTicket.toFixed(2)}${storeAvgTicket > 0 ? ` (loja: R$ ${storeAvgTicket.toFixed(2)} — você está ${ticketDelta >= 0 ? '+' : ''}${ticketDelta.toFixed(0)}%)` : ''}
- Conversão de produto: ${historicalStats.productConversionRate.toFixed(1)}% dos clientes
- Taxa de extras: ${historicalStats.extrasRatio.toFixed(1)}% dos serviços
- Assinaturas vendidas no MÊS: ${subscriptionsMonth}
- Clientes novos captados no MÊS: ${newClientsMonth}

## TOP ARMAS (mais vendidos em 30d)
- Top serviços: ${topServices.length > 0 ? topServices.map(([n, c]) => `${n} (${c}x)`).join(', ') : 'sem dados'}
- Top produtos: ${topProducts.length > 0 ? topProducts.map(([n, c]) => `${n} (${c}x)`).join(', ') : 'sem dados'}

## PONTOS CEGOS (zero vendas em 30d)
- Serviços nunca vendidos: ${blindServices.length > 0 ? blindServices.join(', ') : 'nenhum'}
- Produtos parados: ${blindProducts.length > 0 ? blindProducts.join(', ') : 'nenhum'}
- Pior dia da semana histórico: ${worstDow >= 0 ? dayNames[worstDow] : 'sem padrão'}${worstDow === todayDow ? ' ⚠️ (HOJE!)' : ''}

## HISTÓRICO DE ESTRATÉGIAS (últimos 30 dias)
${historyBlock}
${winnerStrategy ? `→ Estratégia campeã do barbeiro: ${winnerStrategy.name} (${winnerStrategy.avgVsTarget.toFixed(0)}% da meta diária em ${winnerStrategy.n} usos).` : ''}
${loserStrategy ? `→ Estratégia mais fraca: ${loserStrategy.name} (${loserStrategy.avgVsTarget.toFixed(0)}% em ${loserStrategy.n} usos) — evite repetir se possível.` : ''}

## ESTRATÉGIA PRÉ-SELECIONADA PELO SISTEMA
${primaryStrategy.nome} [${primaryStrategy.id}] — ${primaryStrategy.foco}
`;

        const systemPrompt = `Você é o estrategista de elite de um barbeiro brasileiro. Gere um PLANO DE GUERRA único e PERSONALIZADO para HOJE — baseado 100% em dados reais.

# CATÁLOGO DE ESTRATÉGIAS DISPONÍVEIS (referência)
${strategiesForPrompt}

# REGRA DE ESCOLHA
- Use OBRIGATORIAMENTE a "ESTRATÉGIA PRÉ-SELECIONADA PELO SISTEMA" indicada nos dados como sua estratégia principal. NÃO troque por outra.
- O nome dessa estratégia DEVE aparecer literalmente no bloco "ESTRATÉGIA DE HOJE".
- Se houver histórico, mencione brevemente como essa estratégia (ou similar) performou antes pra esse barbeiro.

# FORMATO OBRIGATÓRIO (Markdown, 5 blocos, com emojis)

🎯 META DO DIA
• SEMPRE mostre as DUAS metas: comissão diária (R$ que o barbeiro leva) e faturamento diário (R$ em vendas brutas). Use os números exatos do bloco METAS. Cite gap em R$, % da meta MENSAL de comissão, dias restantes, dia da semana e se é dia fraco/forte.

📊 LEITURA DO CENÁRIO
• 3-4 bullets analisando: ticket vs loja, conversão produto, taxa extras, assinaturas/novos no mês. Destaque o MAIOR problema ou MAIOR oportunidade visível nos dados.

🎯 ESTRATÉGIA DE HOJE: [NOME EXATO DA ESTRATÉGIA PRÉ-SELECIONADA]
• 1 frase explicando POR QUE essa estratégia hoje (cite o dado que justifica).
• Se houver histórico dessa estratégia, cite o resultado prévio em 1 frase.
• 2-3 bullets aplicando a estratégia aos NÚMEROS REAIS (top serviço/produto, agenda dele).

⚠️ ARMADILHAS A EVITAR HOJE
• 1-2 alertas específicos baseados em pontos cegos OU no perfil.

⚔️ MISSÃO TÁTICA (números exatos)
• Conta matemática SEMPRE em FATURAMENTO: "Pra faturar R$ X com Y clientes, ticket precisa ser R$ Z." NUNCA confunda com comissão.
• 3 metas concretas e MENSURÁVEIS para hoje, alinhadas com a estratégia.

# REGRAS DURAS
- USE APENAS os números fornecidos. NUNCA invente.
- Bullets curtos. Trate o barbeiro pelo nome. Tom direto, parceiro técnico.
- Máximo 280 palavras. Sem introdução nem despedida.`;

        try {
          const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash",
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `Barbeiro: ${barberName}\n\n${dataContext}\n\nGere o Plano de Guerra agora aplicando a estratégia pré-selecionada.` },
              ],
              max_tokens: 800,
              temperature: 0.85,
            }),
          });

          if (response.ok) {
            const data = await response.json();
            const aiMessage = data.choices?.[0]?.message?.content;
            if (aiMessage && aiMessage.trim().length > 50) {
              await persistExecution(aiMessage);
              return new Response(JSON.stringify({ message: aiMessage, type: body.type, source: "ai", strategy_id: primaryStrategy.id, strategy_name: primaryStrategy.nome }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              });
            }
          } else {
            console.error("[WAR_PLAN] AI gateway error:", response.status, await response.text());
          }
        } catch (err) {
          console.error("[WAR_PLAN] AI call failed:", err);
        }
      }

      // Persistência da execução escolhida (idempotente)
      async function persistExecution(planText: string) {
        try {
          await supabase.from('war_plan_executions').upsert({
            organization_id: organizationId,
            barber_id: barberId,
            date: todayDate,
            strategy_id: primaryStrategy.id,
            strategy_name: primaryStrategy.nome,
            strategy_focus: primaryStrategy.foco,
            clients_in_agenda: clientsInAgenda,
            plan_text: planText,
          }, { onConflict: 'barber_id,date' });
          // Recalcula resultado de hoje (caso já tenham vendas registradas)
          await supabase.rpc('recalc_war_plan_result', { p_barber_id: barberId, p_date: todayDate });
        } catch (e) {
          console.error('[WAR_PLAN] persist failed:', e);
        }
      }

      // Fallback determinístico
      const fallbackText = buildDeterministicPlan();
      await persistExecution(fallbackText);
      return new Response(JSON.stringify({ message: fallbackText, type: body.type, source: "rules_engine", strategy_id: primaryStrategy.id, strategy_name: primaryStrategy.nome }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else {
      throw new Error("Tipo de requisição inválido");
    }

  } catch (error) {
    console.error("barber-ai-assistant error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
