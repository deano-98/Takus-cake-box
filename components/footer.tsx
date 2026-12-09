import { OpenAnalyticsSettings } from "@/components/analytics/analytics-provider";
import {
  TrackedLink,
  TrackedWhatsAppLink,
} from "@/components/analytics/tracked-link";
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <TrackedLink
          href="/"
          className="footer-brand"
          elementName="site_logo"
          elementLocation="footer"
        >
          Taku's Cake Box<span>Thoughtfully baked. Beautifully shared.</span>
        </TrackedLink>
        <div>
          <span>Have a question?</span>
          {process.env.NEXT_PUBLIC_WHATSAPP_PHONE ? (
            <TrackedWhatsAppLink
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_PHONE.replace(/\D/g, "")}`}
              elementName="contact_whatsapp"
              elementLocation="footer"
            >
              Chat with us on WhatsApp ↗
            </TrackedWhatsAppLink>
          ) : (
            <span>WhatsApp details coming soon</span>
          )}
          <OpenAnalyticsSettings />
        </div>
        <p>© {new Date().getFullYear()} Taku's Cake Box. Baked with love.</p>
      </div>
    </footer>
  );
}
