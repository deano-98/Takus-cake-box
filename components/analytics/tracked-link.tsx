"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackContentClick, trackWhatsAppClick } from "@/lib/analytics";

type TrackedLinkProps = {
  href: string;
  elementName: string;
  elementLocation: string;
  className?: string;
  children: ReactNode;
};

export function TrackedLink({
  href,
  elementName,
  elementLocation,
  className,
  children,
}: TrackedLinkProps) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => trackContentClick(elementName, elementLocation)}
    >
      {children}
    </Link>
  );
}

type TrackedAnchorProps = {
  href: string;
  elementName: string;
  elementLocation: string;
  children: ReactNode;
};

export function TrackedWhatsAppLink({
  href,
  elementName,
  elementLocation,
  children,
}: TrackedAnchorProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackWhatsAppClick(elementName, elementLocation)}
    >
      {children}
    </a>
  );
}
