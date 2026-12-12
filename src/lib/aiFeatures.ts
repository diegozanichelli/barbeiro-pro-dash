/**
 * Interruptor geral da IA do Performance Barber.
 *
 * false = nenhuma tela de IA aparece no app do barbeiro e a função do backend
 *         devolve "desativada" antes de chamar qualquer modelo, então nenhum
 *         crédito é consumido.
 * true  = religa as telas de IA.
 *
 * O backend tem a mesma trava em supabase/functions/barber-ai-assistant/index.ts
 * (bloco "INTERRUPTOR GERAL DA IA"). Desligue os dois juntos.
 */
export const AI_ENABLED = false;
