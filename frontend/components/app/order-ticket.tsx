'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { Order, OrderStatus } from '@/hooks/useCoffeeOrder';

const HEADING: Record<OrderStatus, string> = {
  open: 'Your order',
  checkout: 'Ready to pay',
  placed: 'Order placed',
};

interface OrderTicketProps {
  order: Order;
  onPay: () => Promise<void>;
}

/** The running order with its total, and a pay button at checkout. */
export function OrderTicket({ order, onPay }: OrderTicketProps) {
  const { items, total, number, status } = order;
  const [isPaying, setIsPaying] = useState(false);

  const handlePay = async () => {
    setIsPaying(true);
    try {
      await onPay();
    } catch (error) {
      console.error('Payment failed:', error);
      toast.error('That payment did not go through. Try again.');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <section
      aria-labelledby="order-heading"
      aria-live="polite"
      className="bg-primary text-primary-foreground flex flex-col p-6 lg:min-h-0 lg:p-8"
    >
      <h2 id="order-heading" className="font-display text-4xl">
        {HEADING[status]}
      </h2>
      {status !== 'open' && <p className="mt-2 text-lg tabular-nums">Order number {number}</p>}

      <ul className="rule-double mt-4 flex-1 lg:overflow-y-auto">
        {items.length === 0 && (
          <li className="py-3">Nothing yet. Tell the barista what you want.</li>
        )}
        {items.map(({ name, quantity, price }) => (
          <li
            key={name}
            className="motion-safe:animate-in motion-safe:fade-in flex items-baseline gap-4 border-b border-current/30 py-3 text-lg"
          >
            <span className="w-6 font-semibold tabular-nums">{quantity}</span>
            <span className="flex-1 first-letter:uppercase">{name}</span>
            <span className="tabular-nums">${quantity * price}</span>
          </li>
        ))}
      </ul>

      <p className="mt-6 flex items-baseline justify-between">
        <span className="text-lg">Total</span>
        <span className="font-display text-7xl lining-nums">${total}</span>
      </p>

      {status === 'checkout' && (
        <Button
          size="lg"
          variant="secondary"
          disabled={isPaying}
          onClick={handlePay}
          className="mt-6 h-14 w-full text-lg"
        >
          {isPaying ? 'Paying' : `Pay $${total}`}
        </Button>
      )}
      {status === 'placed' && (
        <p className="mt-6 text-lg">Thanks. We&apos;ll have that right out.</p>
      )}
    </section>
  );
}
