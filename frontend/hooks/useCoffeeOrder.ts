import { useMemo } from 'react';
import { useAgent, useRpc } from '@livekit/components-react';

/** Menu item names mapped to their price in dollars. */
export type Menu = Record<string, number>;

/** `open` while ordering, `checkout` while waiting for payment, then `placed`. */
export type OrderStatus = 'open' | 'checkout' | 'placed';

export interface Order {
  items: { name: string; quantity: number; price: number }[];
  total: number;
  number?: number;
  status: OrderStatus;
}

const EMPTY_MENU: Menu = {};
const EMPTY_ORDER: Order = { items: [], total: 0, status: 'open' };

/**
 * Read the menu and the live order from the agent, and pay for the order.
 *
 * The agent owns both. It publishes them as JSON in its participant attributes, and
 * LiveKit syncs every change here. See `_show_order` in `agent-py/src/agent.py`.
 * Paying is a remote procedure call to `pay_order` in the same file.
 */
export function useCoffeeOrder() {
  const { attributes, identity } = useAgent();
  const { perform } = useRpc();
  const menuJson = attributes?.menu;
  const orderJson = attributes?.order;

  const menu = useMemo<Menu>(() => (menuJson ? JSON.parse(menuJson) : EMPTY_MENU), [menuJson]);
  const order = useMemo<Order>(
    () => (orderJson ? JSON.parse(orderJson) : EMPTY_ORDER),
    [orderJson]
  );

  const pay = async () => {
    if (!identity) return;
    await perform({ destinationIdentity: identity, method: 'pay_order', payload: '' });
  };

  return { menu, order, pay };
}
