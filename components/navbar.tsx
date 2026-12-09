"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/store";
import { trackContentClick } from "@/lib/analytics";
export function Navbar() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === "Tab") {
        const nodes = Array.from(
          document.querySelectorAll<HTMLElement>(
            "#mobile-navigation button, #mobile-navigation a[href]",
          ),
        );
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);
  const links = [
    { href: "/", label: "Home" },
    { href: "/menu", label: "Menu" },
  ];
  return (
    <>
      <header
        className={`site-header premium-header ${pathname === "/" ? "header-on-hero" : ""} ${open ? "nav-open" : ""}`}
      >
        <nav className="nav-shell" aria-label="Main navigation">
          <Link
            href="/"
            className="brand premium-brand"
            onClick={() => trackContentClick("site_logo", "header")}
          >
            <span className="brand-wordmark">
              Taku's Cake Box<span>BAKED WITH LOVE</span>
            </span>
          </Link>
          <div className="desktop-links">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                onClick={() =>
                  trackContentClick(
                    link.href === "/" ? "nav_home" : "nav_menu",
                    "desktop_navigation",
                  )
                }
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="nav-actions">
            <Link
              className="bag-link premium-bag"
              href="/order"
              aria-label={`Basket, ${count} cakes`}
              onClick={() => trackContentClick("view_basket", "header")}
            >
              <ShoppingBag size={18} />
              <span>Basket</span>
              <b>{count}</b>
            </Link>
            <button
              ref={triggerRef}
              className={`menu-toggle two-line-toggle ${open ? "is-open" : ""}`}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
            >
              <span />
              <span />
            </button>
          </div>
        </nav>
      </header>
      <div
        id="mobile-navigation"
        className={`mobile-nav-overlay ${open ? "is-open" : ""}`}
        aria-hidden={!open}
        inert={!open}
      >
        <div className="mobile-nav-top">
          <span>TAKU'S CAKE BOX</span>
          <button
            ref={closeRef}
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            aria-label="Close navigation"
            className="mobile-nav-close"
          >
            CLOSE <span>×</span>
          </button>
        </div>
        <nav aria-label="Mobile navigation">
          {links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              tabIndex={open ? 0 : -1}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={() =>
                trackContentClick(
                  link.href === "/" ? "nav_home" : "nav_menu",
                  "mobile_navigation",
                )
              }
            >
              <small>0{index + 1}</small>
              {link.label}
            </Link>
          ))}
          <Link
            href="/order"
            tabIndex={open ? 0 : -1}
            onClick={() =>
              trackContentClick("view_basket", "mobile_navigation")
            }
          >
            <small>03</small> Basket{" "}
            <span className="mobile-basket-count">{count}</span>
          </Link>
        </nav>
        <div className="mobile-nav-bottom">
          <span>FRESHLY BAKED · FRIDAY DELIVERY</span>
          <span>MADE FOR YOUR MOMENTS</span>
        </div>
      </div>
    </>
  );
}
