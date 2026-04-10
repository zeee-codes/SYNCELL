import { PricingCard } from '@/components/features/PricingCard';

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-semibold text-white">Simple pricing</h1>
        <p className="mt-3 text-slate-300">
          Start free, upgrade when your family needs advanced timeline features.
        </p>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <PricingCard
          title="Free"
          price="$0"
          subtitle="For personal use"
          features={['1 profile', 'Timeline view', 'Basic sharing']}
        />
        <PricingCard
          title="Pro"
          price="$12/mo"
          subtitle="For families and power users"
          features={['Unlimited profiles', 'Priority support', 'Advanced exports']}
          highlighted
        />
      </div>
      <div className="mt-10 overflow-x-auto rounded-2xl border border-white/15 bg-white/10 p-4">
        <table className="w-full min-w-[520px] text-left text-sm text-slate-200">
          <thead className="text-slate-300">
            <tr>
              <th className="pb-3">Feature</th>
              <th className="pb-3">Free</th>
              <th className="pb-3">Pro</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-white/10">
              <td className="py-3">Profiles</td>
              <td>1</td>
              <td>Unlimited</td>
            </tr>
            <tr className="border-t border-white/10">
              <td className="py-3">Share links</td>
              <td>Basic</td>
              <td>Advanced</td>
            </tr>
            <tr className="border-t border-white/10">
              <td className="py-3">Support</td>
              <td>Community</td>
              <td>Priority</td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

