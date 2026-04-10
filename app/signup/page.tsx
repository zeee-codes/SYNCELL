import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const roleOptions = [
  {
    slug: 'user',
    title: 'User',
    description: 'Track your own records, reports, and appointments in one timeline.',
  },
  {
    slug: 'doctor',
    title: 'Doctor',
    description: 'Review shared timelines quickly and add notes for patient follow-up.',
  },
] as const;

export default function SignupRoleSelectionPage() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-5xl items-center px-4 py-10 sm:px-6">
      <section className="w-full">
        <p className="text-center text-sm uppercase tracking-[0.22em] text-cyan-300">Create account</p>
        <h1 className="mt-2 text-center text-3xl font-semibold text-white sm:text-4xl">Choose your role</h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-300">
          Continue signup as a user or doctor.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {roleOptions.map((role) => (
            <Card key={role.slug} className="flex flex-col border-white/15 bg-slate-900/65 p-6">
              <h2 className="text-xl font-semibold text-white">{role.title}</h2>
              <p className="mt-2 flex-1 text-sm text-slate-300">{role.description}</p>
              <Link href={`/signup/${role.slug}`} className="mt-5">
                <Button className="w-full">Continue as {role.title}</Button>
              </Link>
            </Card>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-slate-300">
          Already have an account?{' '}
          <Link href="/login" className="text-cyan-300 hover:text-cyan-200">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
