"use client";

import type { Slide, SlideOf } from "@/lib/content/social";
import { RichSlide } from "@/components/social/slides-more";
import {
  accentText,
  Card,
  Cross,
  Dot,
  Eyebrow,
  FONT_BODY,
  FONT_DISPLAY,
  Heading,
  Para,
  Tick,
  Txt,
  useEditing,
  type Palette,
} from "@/components/social/parts";

/**
 * One component per slide type. Each renders the slide's content block; the panorama positions it
 * inside the content band and draws the shared background and footer. Every piece of text is a
 * <Txt>, which the editor makes editable in place (thumbnails and downloads stay plain).
 */

type P<T extends Slide["t"]> = { s: SlideOf<T>; c: Palette };

const col = (gap: number, center?: boolean) => ({
  display: "flex",
  flexDirection: "column" as const,
  gap,
  minWidth: 0,
  ...(center ? { alignItems: "center", textAlign: "center" as const } : {}),
});
/** Centred slides centre the headline block; cards below it stay full width. */
const mid = (s: { align?: "left" | "center" }) => s.align === "center";
const pad2 = (n: number) => String(n).padStart(2, "0");
const ink = (c: Palette, size: number, weight = 500) => ({
  fontFamily: FONT_BODY,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.4,
  color: c.ink,
  margin: 0,
  overflowWrap: "anywhere" as const,
  minWidth: 0,
});

export function CoverSlide({ s, c }: P<"cover">) {
  const m = mid(s);
  return (
    <div style={col(28, m)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 110} c={c} center={m} />
      <Para
        text={s.sub}
        c={c}
        center={m}
        f="sub"
        placeholder="Add a subtitle"
      />
      {c.carousel && (
        <span
          style={{
            alignSelf: m ? "center" : "flex-start",
            border: `2px solid ${c.eb}`,
            borderRadius: 999,
            padding: "12px 26px",
            fontFamily: FONT_BODY,
            fontWeight: 600,
            fontSize: 22,
            color: c.eb,
            lineHeight: 1.2,
          }}
        >
          Swipe to read →
        </span>
      )}
    </div>
  );
}

export function TextSlide({ s, c }: P<"text">) {
  const m = mid(s);
  return (
    <div style={col(28, m)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 92} c={c} center={m} />
      <Para text={s.body} size={32} c={c} center={m} />
    </div>
  );
}

export function StatSlide({ s, c }: P<"stat">) {
  const m = mid(s);
  const editing = useEditing();
  return (
    <div style={col(28, m)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: s.bigSize ?? 250,
          lineHeight: 0.95,
          letterSpacing: "-0.04em",
          overflowWrap: "anywhere",
          paddingBottom: 8,
        }}
      >
        <Txt
          f="big"
          value={s.big}
          c={c}
          placeholder="42%"
          style={accentText(c)}
        />
      </div>
      <Txt
        as="div"
        f="text"
        value={s.text}
        c={c}
        placeholder="What the number means"
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 500,
          fontSize: s.textSize ?? 50,
          lineHeight: 1.16,
          letterSpacing: "-0.01em",
          color: c.ink,
          overflowWrap: "anywhere",
        }}
      />
      <Para
        text={s.body}
        c={c}
        center={m}
        placeholder="Extra detail (optional)"
      />
      {(s.src || editing) && (
        <Txt
          as="p"
          f="src"
          value={s.src}
          c={c}
          placeholder="Source (optional)"
          style={{ ...ink(c, 19), color: c.sub }}
        />
      )}
    </div>
  );
}

export function ListSlide({ s, c }: P<"list">) {
  const m = mid(s);
  const editing = useEditing();
  return (
    <div style={col(28)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 78} c={c} center={m} />
      <div style={col(16)}>
        {s.items.map(([h, x], j) =>
          s.tags ? (
            <Card
              key={j}
              c={c}
              style={{ flexDirection: "row", alignItems: "center", gap: 22 }}
            >
              <Tag label={h} c={c} f={`items.${j}.0`} />
              <Txt
                as="p"
                f={`items.${j}.1`}
                value={x}
                c={c}
                placeholder="What happens"
                style={{ ...ink(c, 30), flex: 1 }}
              />
            </Card>
          ) : (
            <Card
              key={j}
              c={c}
              style={{ flexDirection: "row", alignItems: "center", gap: 22 }}
            >
              <Dot c={c}>{pad2(j + 1)}</Dot>
              <div style={{ ...col(4), flex: 1 }}>
                <Txt
                  as="p"
                  f={`items.${j}.0`}
                  value={h}
                  c={c}
                  placeholder="Step title"
                  style={{
                    ...ink(c, 32, 600),
                    fontFamily: FONT_DISPLAY,
                    lineHeight: 1.2,
                    letterSpacing: "-0.01em",
                  }}
                />
                {(x || editing) && (
                  <Txt
                    as="p"
                    f={`items.${j}.1`}
                    value={x}
                    c={c}
                    placeholder="One line of detail"
                    style={{
                      ...ink(c, 23, 400),
                      color: c.mut,
                      lineHeight: 1.45,
                    }}
                  />
                )}
              </div>
            </Card>
          ),
        )}
      </div>
    </div>
  );
}

/** "AI" / "People" style label used by tagged lists. */
function Tag({ label, c, f }: { label: string; c: Palette; f: string }) {
  const ai = label.trim().toUpperCase() === "AI";
  const color = ai
    ? c.dark
      ? "#2DD4BF"
      : "#0D9488"
    : c.dark
      ? "#FBBF24"
      : "#B45309";
  return (
    <span
      style={{
        width: 128,
        flexShrink: 0,
        borderRadius: 10,
        padding: "8px 0",
        textAlign: "center",
        background: ai ? "rgba(45,212,191,0.18)" : "rgba(251,191,36,0.18)",
        overflow: "hidden",
      }}
    >
      <Txt
        f={f}
        value={label}
        c={c}
        placeholder="TAG"
        style={{
          color,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: 17,
          letterSpacing: "0.1em",
          lineHeight: 1.4,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      />
    </span>
  );
}

export function CheckSlide({ s, c }: P<"check">) {
  const m = mid(s);
  return (
    <div style={col(28)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 84} c={c} center={m} />
      <Card c={c} style={{ gap: 24, padding: "36px 30px" }}>
        {s.items.map((x, j) => (
          <div
            key={j}
            style={{ display: "flex", alignItems: "center", gap: 18 }}
          >
            <Dot c={c} size={40}>
              <Tick size={20} color={c.dot.fg} />
            </Dot>
            <Txt
              as="p"
              f={`items.${j}`}
              value={x}
              c={c}
              placeholder="A point worth ticking"
              style={{ ...ink(c, 27), flex: 1 }}
            />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function CompareSlide({ s, c }: P<"compare">) {
  const m = mid(s);
  return (
    <div style={col(28)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 84} c={c} center={m} />
      <div style={{ display: "flex", gap: 20, alignItems: "stretch" }}>
        {[s.left, s.right].map((side, k) => {
          const bad = Boolean(side.bad);
          const key = k === 0 ? "left" : "right";
          const mark = bad ? "#FB7185" : c.eb;
          return (
            <Card
              key={k}
              c={c}
              style={{
                flex: "1 1 0",
                gap: 22,
                padding: "30px 30px 36px",
                ...(k === 1 ? c.cardWin : {}),
              }}
            >
              <span
                style={{
                  alignSelf: "flex-start",
                  borderRadius: 999,
                  padding: "8px 18px",
                  background: bad
                    ? "rgba(251,113,133,0.16)"
                    : "rgba(45,212,191,0.16)",
                  maxWidth: "100%",
                }}
              >
                <Txt
                  f={`${key}.h`}
                  value={side.h}
                  c={c}
                  placeholder="Column title"
                  style={{
                    color: bad ? (c.dark ? "#FDA4AF" : "#BE123C") : c.eb,
                    fontFamily: FONT_BODY,
                    fontWeight: 600,
                    fontSize: 22,
                    lineHeight: 1.3,
                    overflowWrap: "anywhere",
                  }}
                />
              </span>
              {side.items.map((x, j) => (
                <div
                  key={j}
                  style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
                >
                  <span
                    style={{
                      paddingTop: 6,
                      color: mark,
                      fontFamily: FONT_BODY,
                      fontWeight: 600,
                      fontSize: 24,
                      lineHeight: 1,
                    }}
                  >
                    {bad ? (
                      <Cross size={22} color={mark} />
                    ) : side.icon ? (
                      side.icon
                    ) : (
                      <Tick size={22} color={mark} />
                    )}
                  </span>
                  <Txt
                    as="p"
                    f={`${key}.items.${j}`}
                    value={x}
                    c={c}
                    placeholder="Point"
                    style={{ ...ink(c, 24), flex: 1 }}
                  />
                </div>
              ))}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function QuoteSlide({ s, c }: P<"quote">) {
  const editing = useEditing();
  return (
    <div style={col(10, mid(s))}>
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 600,
          fontSize: 260,
          lineHeight: 0.8,
          height: 170,
          overflow: "hidden",
        }}
      >
        <span style={accentText(c)}>“</span>
      </div>
      <Txt
        as="div"
        f="text"
        value={s.text}
        hl={s.hl}
        c={c}
        placeholder="A line worth remembering"
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 500,
          fontSize: s.size ?? 72,
          lineHeight: 1.12,
          letterSpacing: "-0.015em",
          color: c.ink,
          overflowWrap: "anywhere",
        }}
      />
      {(s.by || editing) && (
        <p style={{ ...ink(c, 24), color: c.sub, marginTop: 24 }}>
          — <Txt f="by" value={s.by} c={c} placeholder="Who said it" />
        </p>
      )}
    </div>
  );
}

export function ChipsSlide({ s, c }: P<"chips">) {
  const m = mid(s);
  return (
    <div style={col(28)}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 84} c={c} center={m} />
      <Card c={c} style={{ gap: 26, padding: "34px 30px" }}>
        {s.groups.map(([g, list], j) => (
          <div key={j} style={col(14)}>
            <Txt
              as="p"
              f={`groups.${j}.0`}
              value={g}
              c={c}
              placeholder="Group name"
              style={{
                ...ink(c, 28, 600),
                fontFamily: FONT_DISPLAY,
                lineHeight: 1.2,
              }}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {list.map((x, k) => (
                <span
                  key={k}
                  style={{
                    borderRadius: 999,
                    padding: "11px 22px",
                    ...c.chip,
                    maxWidth: "100%",
                  }}
                >
                  <Txt
                    f={`groups.${j}.1.${k}`}
                    value={x}
                    c={c}
                    placeholder="Tag"
                    style={{
                      fontFamily: FONT_BODY,
                      fontWeight: 500,
                      fontSize: 22,
                      lineHeight: 1.3,
                      color: c.ink,
                      overflowWrap: "anywhere",
                    }}
                  />
                </span>
              ))}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function CtaSlide({ s, c }: P<"cta">) {
  const editing = useEditing();
  return (
    <div style={{ ...col(34), alignItems: "center", textAlign: "center" }}>
      <Eyebrow label={s.eb} c={c} center fallback="Let’s talk" />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 96} c={c} center />
      <Para text={s.body} size={28} c={c} center />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 16,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            borderRadius: 999,
            padding: "22px 44px",
            background: c.btn.bg,
            boxShadow: c.btn.shadow,
            border: c.btn.border,
            maxWidth: "100%",
          }}
        >
          <Txt
            f="btn"
            value={s.btn ?? ""}
            fallback="Start a conversation"
            c={c}
            style={{
              color: c.btn.fg,
              fontFamily: FONT_BODY,
              fontWeight: 600,
              fontSize: 26,
              lineHeight: 1.2,
              overflowWrap: "anywhere",
            }}
          />
          <span
            aria-hidden
            style={{
              color: c.btn.fg,
              fontFamily: FONT_BODY,
              fontWeight: 600,
              fontSize: 26,
              lineHeight: 1.2,
            }}
          >
            →
          </span>
        </span>
        {(s.btn2 || editing) && (
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 999,
              padding: "20px 40px",
              border: `2px solid ${c.dark ? "rgba(255,255,255,0.28)" : "#CBD5E1"}`,
              maxWidth: "100%",
            }}
          >
            <Txt
              f="btn2"
              value={s.btn2 ?? ""}
              c={c}
              placeholder="Second button (optional)"
              style={{
                color: c.ink,
                fontFamily: FONT_BODY,
                fontWeight: 600,
                fontSize: 26,
                lineHeight: 1.2,
                overflowWrap: "anywhere",
              }}
            />
          </span>
        )}
      </div>
      <p style={{ ...ink(c, 22), color: c.sub }}>PiCode · Bengaluru · Dubai</p>
      <span
        style={{
          borderRadius: 999,
          padding: "12px 24px",
          background: "rgba(45,212,191,0.14)",
          color: c.eb,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: 20,
          lineHeight: 1.3,
        }}
      >
        Follow Picode for more on AI-native engineering
      </span>
    </div>
  );
}

export function SlideContent({ s, c }: { s: Slide; c: Palette }) {
  switch (s.t) {
    case "cover":
      return <CoverSlide s={s} c={c} />;
    case "text":
      return <TextSlide s={s} c={c} />;
    case "stat":
      return <StatSlide s={s} c={c} />;
    case "list":
      return <ListSlide s={s} c={c} />;
    case "check":
      return <CheckSlide s={s} c={c} />;
    case "compare":
      return <CompareSlide s={s} c={c} />;
    case "quote":
      return <QuoteSlide s={s} c={c} />;
    case "chips":
      return <ChipsSlide s={s} c={c} />;
    case "cta":
      return <CtaSlide s={s} c={c} />;
    default:
      return <RichSlide s={s} c={c} />;
  }
}
