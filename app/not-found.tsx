import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-28 text-center">
      <div className="display text-[120px] leading-none font-bold text-brand">404</div>
      <h1 className="display text-3xl font-bold mt-4">Nothing at this address</h1>
      <p className="text-muted mt-2">This item or collection doesn&apos;t exist, or it was burned.</p>
      <Link href="/explore" className="btn btn-primary mt-8">Back to Explore</Link>
    </div>
  );
}
