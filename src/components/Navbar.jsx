import { useState } from "react"

import { Menu, X, Files } from "lucide-react"

const links = [
  { label: "Overview", href: "#overview" },
  { label: "Financials", href: "#financials" },
  { label: "Journey", href: "#journey" },
  { label: "Ownership", href: "#ownership" },
  { label: "Data Quality", href: "#data-quality" },
  { label: "Filings", href: "#filings" },
]

function Navbar({ showQuality }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a
          href="#overview"
          className="brand"
          onClick={() => setMenuOpen(false)}
        >
          <Files size={30} strokeWidth={2} aria-hidden="true" />

          <span>FileSure</span>
        </a>

        <button
          type="button"
          className="menu-button"
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? (
            <X size={26} aria-hidden="true" />
          ) : (
            <Menu size={26} aria-hidden="true" />
          )}
        </button>

        <nav
          id="main-navigation"
          className={`nav-links ${menuOpen ? "open" : ""}`}
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => {
                setMenuOpen(false)
                if (link.href === "#data-quality") showQuality?.("All")
              }}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

export default Navbar