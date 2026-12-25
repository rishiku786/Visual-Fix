const links = ['Menu', 'About', 'Order'];

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-8 py-4 bg-white shadow-sm">
      <a href="/" className="text-xl font-bold text-amber-700">
        Bloom Bakery
      </a>
      <ul className="flex gap-6 text-sm">
        {links.map((link) => (
          <li key={link}>
            <a href={`#${link.toLowerCase()}`} className="hover:text-amber-700">
              {link}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
