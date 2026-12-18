import { CalendarDays, Factory, MapPin, Sparkles } from "lucide-react";
import { fmt, type State } from "./domain";

export function Hero({ s }: { s: State | null }) {
  return (
    <div className="hero">
      <div className="hero-decoration" aria-hidden>
        <div className="orbit one" />
        <div className="orbit two" />
        <div className="orbit three" />
        <span
          className="hero-symbol"
          style={
            s?.logo
              ? {
                  backgroundImage: `url("${s?.logo}")`,
                  backgroundSize: "contain",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {!s?.logo && <Factory size={46} strokeWidth={1.25} />}
        </span>
        <Sparkles className="hero-spark" size={22} />
      </div>
      <div className="hero-main">
        <div className="hero-kicker">
          <span /> OPERATIONS HUB
        </div>
        <h1>Operations Dashboard</h1>
        <p>Your people, shifts and operations in one place.</p>
        <div className="hero-meta">
          <span>
            <Factory size={15} />
            {s?.name ?? "Ironwood Components"}
          </span>
          <span>
            <MapPin size={15} />
            Melbourne, VIC
          </span>
          <span>
            <CalendarDays size={15} />
            {s
              ? fmt(s.clock, { weekday: "long", day: "numeric", month: "long" })
              : "Melbourne time"}
          </span>
        </div>
      </div>
    </div>
  );
}
