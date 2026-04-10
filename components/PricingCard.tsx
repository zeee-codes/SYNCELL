import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface PricingCardProps {
  title: string;
  price: string;
  subtitle: string;
  features: string[];
  highlighted?: boolean;
}

export function PricingCard({
  title,
  price,
  subtitle,
  features,
  highlighted,
}: PricingCardProps) {
  return (
    <Card className={`p-6 ${highlighted ? "border-cyan-300/50" : ""}`}>
      <h3 className="text-xl font-semibold text-white">{title}</h3>
      <p className="mt-2 text-3xl font-semibold text-white">{price}</p>
      <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
      <ul className="mt-6 space-y-2 text-sm text-slate-200">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <Check className="h-4 w-4 text-cyan-300" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Button className="mt-6 w-full" variant={highlighted ? "default" : "secondary"}>
        Choose {title}
      </Button>
    </Card>
  );
}

