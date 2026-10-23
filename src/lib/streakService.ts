/**
 * Servicio para la gestión y cálculo de la Racha de Pedidos diaria
 * Cuenta cualquier pedido completado o solicitado (motos, motocarro, comida, paquetes)
 */

export interface StreakState {
  count: number;
  isLitToday: boolean;
  lastOrderDate: string | null; // "YYYY-MM-DD"
  history: string[]; // Fechas ordenadas "YYYY-MM-DD"
  justIgnited?: boolean;
}

const STORAGE_KEY = 'traigo_order_streak';

/**
 * Obtiene la fecha local en formato YYYY-MM-DD
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retorna la fecha de ayer en formato YYYY-MM-DD
 */
export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

/**
 * Lee el estado actual de la racha desde localStorage
 */
export function getSavedStreak(): StreakState {
  if (typeof window === 'undefined') {
    return { count: 0, isLitToday: false, lastOrderDate: null, history: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { count: 0, isLitToday: false, lastOrderDate: null, history: [] };
    }
    const parsed = JSON.parse(raw);
    const today = getLocalDateString();
    const yesterday = getYesterdayDateString();

    const lastOrder = parsed.lastOrderDate;
    const isLitToday = lastOrder === today;

    // Si el último pedido no fue hoy ni ayer, la racha activa se perdió (cuenta 0 hasta el próximo pedido)
    let count = Number(parsed.count) || 0;
    if (lastOrder && lastOrder !== today && lastOrder !== yesterday) {
      count = 0;
    }

    return {
      count,
      isLitToday,
      lastOrderDate: lastOrder || null,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return { count: 0, isLitToday: false, lastOrderDate: null, history: [] };
  }
}

/**
 * Guarda el estado de la racha
 */
export function saveStreak(streak: StreakState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(streak));
    window.dispatchEvent(new CustomEvent('traigo_streak_updated', { detail: streak }));
  } catch (err) {
    console.warn('Error saving streak:', err);
  }
}

/**
 * Registra un pedido realizado hoy (enciende la racha si estaba apagada)
 */
export function recordTodayOrder(): StreakState {
  const current = getSavedStreak();
  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  // Si ya estaba encendida hoy, no cambia la cuenta
  if (current.isLitToday && current.lastOrderDate === today) {
    return current;
  }

  let newCount = 1;
  if (current.lastOrderDate === yesterday) {
    newCount = current.count + 1;
  }

  const newHistory = Array.from(new Set([...current.history, today])).sort();

  const newState: StreakState = {
    count: newCount,
    isLitToday: true,
    lastOrderDate: today,
    history: newHistory,
    justIgnited: true,
  };

  saveStreak(newState);
  return newState;
}

/**
 * Sincroniza la racha a partir del historial real de pedidos de la base de datos
 */
export function syncStreakFromOrders(orders: Array<{ created_at?: string; status?: string }>): StreakState {
  if (!orders || orders.length === 0) {
    return getSavedStreak();
  }

  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  // Extraer fechas únicas de pedidos válidos
  const dateSet = new Set<string>();
  orders.forEach((o) => {
    if (o.created_at && o.status !== 'cancelado') {
      const d = getLocalDateString(new Date(o.created_at));
      dateSet.add(d);
    }
  });

  const sortedDates = Array.from(dateSet).sort();
  const hasOrderToday = sortedDates.includes(today);
  const hasOrderYesterday = sortedDates.includes(yesterday);

  // Calcular días consecutivos hacia atrás
  let streak = 0;
  let checkDate = new Date();

  // Si hoy no pidió, empezamos a comprobar desde ayer
  if (!hasOrderToday) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const dateStr = getLocalDateString(checkDate);
    if (dateSet.has(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  const currentLocal = getSavedStreak();
  const finalState: StreakState = {
    count: Math.max(streak, hasOrderToday ? currentLocal.count : 0),
    isLitToday: hasOrderToday || currentLocal.isLitToday,
    lastOrderDate: hasOrderToday ? today : (hasOrderYesterday ? yesterday : currentLocal.lastOrderDate),
    history: Array.from(new Set([...currentLocal.history, ...sortedDates])).sort(),
  };

  saveStreak(finalState);
  return finalState;
}
