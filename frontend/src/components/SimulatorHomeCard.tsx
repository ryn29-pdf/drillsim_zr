const SUPPORT_CREDITS = [
  "Juned - Tool Pusher Rig PDSI #08.1/H40D-M",
  "Hendro W - Tool Pusher PDSI #55.2/XJ550-M",
  "Yazid Zikra - Technical Support Engineer",
  "Adelia Oktaviani - Drilling & Well Control Advices",
  "Toni Dwi Setiawan - Petroleum Engineer",
];

interface SimulatorHomeCardProps {
  headingId?: string;
  headingLevel?: 1 | 2;
}

/** Shared DrillSim-ZR v.1.0 welcome and credits card used in both Student Home and Instructor Home. */
export function SimulatorHomeCard({
  headingId = "simulator-home-heading",
  headingLevel = 1,
}: SimulatorHomeCardProps) {
  const HeadingTag = headingLevel === 2 ? "h2" : "h1";
  return (
    <section className="sim-welcome-card" aria-labelledby={headingId}>
      <div className="sim-version-badge">DrillSim-ZR v.1.0</div>

      <div className="sim-creator-block">
        <p className="sim-creator-line">Created By ZR Team</p>
        <p className="sim-creator-sub">100% Karya Anak Indonesia</p>
      </div>

      <HeadingTag id={headingId} className="sim-welcome-heading">
        Hi Engineer, Do you ready ?
      </HeadingTag>
      <p className="sim-welcome-subtitle">
        Web Based Drilling, Well Control &amp; Workover Simulator
      </p>

      <div className="sim-credits-card">
        <p className="sim-credits-heading">Special Thanks for The Support</p>
        <ul className="sim-credits-list">
          {SUPPORT_CREDITS.map((credit) => (
            <li key={credit}>{credit}</li>
          ))}
        </ul>
      </div>

      <p className="sim-location-line">Bekasi | Jawa Barat | Indonesia</p>
    </section>
  );
}
