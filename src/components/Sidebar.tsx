'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/sources', label: 'Sources' },
  { href: '/variables', label: 'Variables' },
  { href: '/templates', label: 'Templates' },
  { href: '/generate', label: 'Generate' },
  { href: '/documents', label: 'Documents' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav className="w-48 bg-gray-900 text-white flex flex-col shrink-0">
      <div className="p-4 text-xl font-bold border-b border-gray-700">
        VibeDocs
      </div>
      <ul className="flex-1 py-2">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`block px-4 py-3 text-sm transition-colors ${
                  active
                    ? 'bg-gray-700 text-white font-medium'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
