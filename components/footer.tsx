import Link from "next/link";
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <Link href="/" className="footer-brand">
          Taku's Cake Box<span>Thoughtfully baked. Beautifully shared.</span>
        </Link>
        <div>
          <span>Have a question?</span>
          {process.env.NEXT_PUBLIC_WHATSAPP_PHONE ? (
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_PHONE.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
            >
              Chat with us on WhatsApp ↗
            </a>
          ) : (
            <span>WhatsApp details coming soon</span>
          )}
        </div>
        <p>© {new Date().getFullYear()} Taku's Cake Box. Baked with love.</p>
      </div>
    </footer>
  );
}
