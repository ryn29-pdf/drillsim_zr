import { useRef, useState, type KeyboardEvent } from "react";

interface SlideItem {
  src: string;
  width: number;
  height: number;
  alt: string;
}

const SLIDES: readonly SlideItem[] = [
  {
    src: "/images/drillsim-panel-1.jpg",
    width: 700,
    height: 554,
    alt: "DrillSim-ZR v.1.0 tablet view showing drillpipe pressure, casing pressure, and choke control panel",
  },
  {
    src: "/images/drillsim-panel-2.png",
    width: 700,
    height: 554,
    alt: "DrillSim-ZR v.1.0 laptop view showing BOP stack control and pressure gauges",
  },
  {
    src: "/images/drillsim-panel-3.jpg",
    width: 1024,
    height: 614,
    alt: "DrillSim-ZR v.1.0 laptop view showing standpipe manifold and choke manifold schematic",
  },
];

/** Interactive 3-slide product gallery with smooth horizontal track transition. */
export function ShowcaseCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  function goToSlide(nextIdx: number) {
    setCurrentIndex((nextIdx + SLIDES.length) % SLIDES.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(currentIndex - 1);
      prevBtnRef.current?.focus();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(currentIndex + 1);
      nextBtnRef.current?.focus();
    }
  }

  return (
    <div
      id="showcase-slider"
      className="showcase-slider"
      role="region"
      aria-roledescription="carousel"
      aria-label="DrillSim-ZR simulator previews"
      onKeyDown={handleKeyDown}
    >
      <div
        id="slider-track"
        className="showcase-track"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {SLIDES.map((slide, index) => (
          <div key={slide.src} className="showcase-slide">
            <img
              id={index === currentIndex ? "slider-image" : undefined}
              data-slide-index={index}
              data-active={index === currentIndex ? "true" : "false"}
              className="showcase-image"
              src={slide.src}
              width={slide.width}
              height={slide.height}
              fetchPriority={index === 0 ? "high" : "auto"}
              draggable={false}
              alt={slide.alt}
            />
          </div>
        ))}
      </div>

      <button
        ref={prevBtnRef}
        type="button"
        id="slider-prev"
        className="slider-arrow slider-arrow--prev"
        aria-label="Previous photo"
        onClick={() => goToSlide(currentIndex - 1)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <button
        ref={nextBtnRef}
        type="button"
        id="slider-next"
        className="slider-arrow slider-arrow--next"
        aria-label="Next photo"
        onClick={() => goToSlide(currentIndex + 1)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <span id="slider-counter" className="slider-counter" aria-live="polite">
        {currentIndex + 1} / {SLIDES.length}
      </span>
    </div>
  );
}
