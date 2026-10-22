import { Link } from 'wouter';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-num text-8xl font-bold text-primary">404</p>
      <h1 className="font-display mt-4 text-3xl font-black">Такої сторінки немає</h1>
      <p className="mt-2 text-muted-foreground">Схоже, її віднесло вітром. Тенти на місці — на головній.</p>
      <Link href="/" data-testid="link-404-home" className="mt-6 inline-flex rounded-sm bg-secondary px-6 py-4 font-bold text-secondary-foreground">На головну</Link>
    </div>
  );
}
