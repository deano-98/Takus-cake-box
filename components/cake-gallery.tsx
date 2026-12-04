"use client";
import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
export function CakeGallery({
  name,
  images,
}: {
  name: string;
  images: string[];
}) {
  const [active, setActive] = useState(0);
  const change = (index: number) =>
    setActive((index + images.length) % images.length);
  return (
    <div className="detail-image-column">
      <div className="detail-main-image gallery-image" key={images[active]}>
        <Image
          src={images[active]}
          alt={`${name} — view ${active + 1}`}
          fill
          priority={active === 0}
          sizes="(max-width: 800px) 100vw, 58vw"
          unoptimized
        />
        <span className="gallery-count">
          {String(active + 1).padStart(2, "0")} /{" "}
          {String(images.length).padStart(2, "0")}
        </span>
        {images.length > 1 && (
          <div className="gallery-controls">
            <button
              type="button"
              onClick={() => change(active - 1)}
              aria-label="Previous cake photograph"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => change(active + 1)}
              aria-label="Next cake photograph"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbnails" aria-label="Choose cake photograph">
          {images.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className={active === index ? "is-active" : ""}
              aria-label={`Show photograph ${index + 1}`}
              aria-pressed={active === index}
            >
              <Image src={src} alt="" fill sizes="90px" unoptimized />
            </button>
          ))}
        </div>
      )}
      <div className="detail-image-caption">
        <span>MADE FRESH TO ORDER</span>
        <span>
          {String(active + 1).padStart(2, "0")} /{" "}
          {String(images.length).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}
