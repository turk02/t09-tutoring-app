import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import type { Strategy } from "./framework";
import { DomainStrategies } from "./DomainStrategies";

export function StrategyLearning({ strategies, initialFocus, children }: { strategies: Strategy[]; initialFocus?: string; children?: ReactNode }) {
  return <Card title="A Little Learning Before Practice">
    <p className="text-sm">Choose a domain, then a strategy to take into practice.</p>
    <DomainStrategies strategies={strategies} initialFocus={initialFocus} label="A Little Learning Before Practice" selectable />
    <div className="mt-5">{children}</div>
  </Card>;
}
