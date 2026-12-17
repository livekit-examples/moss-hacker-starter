import type { Menu } from '@/hooks/useCoffeeOrder';

interface MenuBoardProps {
  menu: Menu;
}

/** The menu, as sent by the agent. */
export function MenuBoard({ menu }: MenuBoardProps) {
  const items = Object.entries(menu);

  return (
    <section aria-labelledby="menu-heading" className="p-6 lg:overflow-y-auto lg:p-8">
      <h2 id="menu-heading" className="font-display text-4xl">
        Menu
      </h2>

      <ul className="rule-double mt-4">
        {items.length === 0 && <li className="text-muted-foreground py-3">Getting the menu</li>}
        {items.map(([name, price]) => (
          <li key={name} className="flex justify-between gap-4 border-b py-3">
            <span className="font-medium first-letter:uppercase">{name}</span>
            <span className="text-muted-foreground tabular-nums">${price}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
