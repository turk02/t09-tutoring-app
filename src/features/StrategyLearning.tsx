import { Card } from "@/components/ui";
import type { Strategy } from "./framework";
import { DomainStrategies } from "./DomainStrategies";

export function StrategyLearning({ strategies, initialFocus }: { strategies: Strategy[]; initialFocus?: string }) {
  return <Card className="strategy-learning" title="A Little Learning Before Practice">
    <p className="text-sm">Choose a domain, then a strategy to take into practice.</p>
    <DomainStrategies strategies={strategies} initialFocus={initialFocus} label="A Little Learning Before Practice" selectable />
  </Card>;
}
