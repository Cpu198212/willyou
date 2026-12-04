import { useEffect, useRef, useState } from "react";
import { bindMusicUnlock, musicIsOn, startMusic, subscribeMusic, toggleMusic } from "@/lib/soft-music";
import { Clapperboard, Heart, Volume2, VolumeX } from "lucide-react";

const SHOWTIME = new Date(2026, 11, 16, 19, 0, 0);

const TAUNTS = [
  "nice try 😌",
  "that button is shy 💙",
  "claire. be serious ✨",
  "it ran. as it should 💨",
  "wrong one, pretty 🤍",
  "you can't catch a no 💫",
  "the yes is right there 🎬",
  "absolutely not 💙",
  "still no 🌙",
  "give it up, it's a yes ✨",
];

const FLOATS: { emoji: string; top: string; left: string; delay: string; size: string }[] = [
  { emoji: "💙", top: "7%", left: "8%", delay: "0s", size: "text-2xl" },
  { emoji: "✨", top: "12%", left: "78%", delay: "0.5s", size: "text-xl" },
  { emoji: "🎬", top: "20%", left: "88%", delay: "1.1s", size: "text-2xl" },
  { emoji: "🌙", top: "28%", left: "6%", delay: "1.7s", size: "text-xl" },
  { emoji: "🤍", top: "62%", left: "10%", delay: "0.8s", size: "text-2xl" },
  { emoji: "💫", top: "56%", left: "84%", delay: "1.3s", size: "text-xl" },
  { emoji: "🎬", top: "72%", left: "82%", delay: "0.3s", size: "text-2xl" },
  { emoji: "✨", top: "4%", left: "46%", delay: "2s", size: "text-xl" },
  { emoji: "💙", top: "48%", left: "4%", delay: "1.9s", size: "text-lg" },
  { emoji: "💫", top: "36%", left: "90%", delay: "0.7s", size: "text-lg" },
  { emoji: "🤍", top: "78%", left: "16%", delay: "1.5s", size: "text-xl" },
  { emoji: "✨", top: "16%", left: "18%", delay: "2.4s", size: "text-lg" },
];

const RIBBON = ["💙", "✨", "🤍", "🎬", "💫", "🌙", "💙", "✨"];

function MusicButton() {
  const [on, setOn] = useState(musicIsOn);

  useEffect(() => {
    return subscribeMusic(setOn);
  }, []);

  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={() => toggleMusic()}
      aria-label={on ? "pause the music" : "play romantic music"}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-mist bg-pearl px-4 text-sm font-medium text-navy lift"
    >
      {on ? <Volume2 className="size-4 text-sapphire" aria-hidden="true" /> : <VolumeX className="size-4 text-sapphire" aria-hidden="true" />}
      {on ? "music on" : "music"}
    </button>
  );
}

type Spot = { x: number; y: number };

function pickSpot(zone: HTMLElement, btn: HTMLElement, clientX: number, clientY: number): Spot {
  const zr = zone.getBoundingClientRect();
  const bw = btn.offsetWidth;
  const bh = btn.offsetHeight;
  const margin = 8;
  const maxX = Math.max(margin, zr.width - bw - margin);
  const maxY = Math.max(margin, zr.height - bh - margin);
  const cur = btn.getBoundingClientRect();
  const curX = cur.left - zr.left;
  const curY = cur.top - zr.top;
  let best: Spot = { x: margin, y: margin };
  let bestScore = -1;
  for (let i = 0; i < 22; i++) {
    const x = margin + Math.random() * Math.max(0, maxX - margin);
    const y = margin + Math.random() * Math.max(0, maxY - margin);
    const cx = zr.left + x + bw / 2;
    const cy = zr.top + y + bh / 2;
    const fromFinger = Math.hypot(cx - clientX, cy - clientY);
    const fromCur = Math.hypot(x - curX, y - curY);
    const score = fromFinger + fromCur * 0.45;
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best;
}

function AskScreen({ onYes }: { onYes: () => void }) {
  const zoneRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<Spot | null>(null);
  const [taunt, setTaunt] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const triesRef = useRef(0);

  useEffect(() => {
    const zone = zoneRef.current;
    const btn = btnRef.current;
    if (!zone || !btn) return;

    const zr = zone.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    setPos({ x: br.left - zr.left, y: br.top - zr.top });

    let lastMove = 0;
    const move = (x: number, y: number) => {
      const now = Date.now();
      if (now - lastMove < 90) return;
      lastMove = now;
      const z = zoneRef.current;
      const b = btnRef.current;
      if (!z || !b) return;
      setPos(pickSpot(z, b, x, y));
      const n = triesRef.current;
      triesRef.current = n + 1;
      setTries(n + 1);
      setTaunt(TAUNTS[n % TAUNTS.length]);
      startMusic();
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(12);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      move(event.clientX, event.clientY);
    };
    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      move(event.clientX, event.clientY);
    };
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      move(event.clientX, event.clientY);
    };
    const onTouch = (event: TouchEvent) => {
      event.preventDefault();
      const touch = event.changedTouches[0] ?? event.touches[0];
      if (touch) move(touch.clientX, touch.clientY);
    };

    btn.addEventListener("pointerdown", onPointerDown, { passive: false });
    btn.addEventListener("pointerenter", onPointerEnter);
    btn.addEventListener("click", onClick);
    btn.addEventListener("touchstart", onTouch, { passive: false });
    return () => {
      btn.removeEventListener("pointerdown", onPointerDown);
      btn.removeEventListener("pointerenter", onPointerEnter);
      btn.removeEventListener("click", onClick);
      btn.removeEventListener("touchstart", onTouch);
    };
  }, []);

  return (
    <div className="h-dvh bg-ice">
      <main className="mx-auto flex h-full w-full max-w-md flex-col overflow-hidden bg-pearl">
        <div ref={zoneRef} className="relative min-h-0 flex-1 overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {FLOATS.map((item, index) => (
              <span
                key={`${item.emoji}-${index}`}
                className={`float-emoji absolute ${item.size}`}
                style={{ top: item.top, left: item.left, animationDelay: item.delay }}
              >
                {item.emoji}
              </span>
            ))}
          </div>

          <div className="pointer-events-none absolute top-3 right-3 z-40">
            <div className="pointer-events-auto">
              <MusicButton />
            </div>
          </div>

          <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center px-6 pb-24 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-ice text-sapphire ring-4 ring-pearl lift">
              <Heart className="size-8" fill="currentColor" aria-hidden="true" />
            </span>
            <p className="mt-5 text-xs font-medium tracking-widest text-sapphire">FOR CLAIRE</p>
            <p className="mt-3 text-xl" aria-hidden="true">
              💙 ✨ 🤍 🎬 💫
            </p>
            <h1 className="mt-3 max-w-xs font-display text-5xl italic leading-tight text-navy">
              will you come with me for a date?
            </h1>
            <p className="mt-4 max-w-xs text-base leading-relaxed text-navy">
              avengers: doomsday. december 16. you and me.
            </p>
          </div>

          <button
            ref={btnRef}
            type="button"
            data-testid="no-date"
            aria-label="no, but it will not stay still"
            className={
              pos
                ? "flee-btn absolute z-20 h-12 min-w-24 rounded-full border border-mist bg-pearl px-8 text-base font-medium text-navy lift"
                : "flee-btn absolute bottom-4 left-1/2 z-20 h-12 min-w-24 -translate-x-1/2 rounded-full border border-mist bg-pearl px-8 text-base font-medium text-navy lift"
            }
            style={pos ? { left: pos.x, top: pos.y } : undefined}
          >
            no
          </button>
        </div>

        <div className="dock relative z-30 bg-pearl px-5 pt-2">
          <p className="mb-3 min-h-6 text-center text-sm text-sapphire" aria-live="polite">
            {taunt ?? "one of these means december 16"}
            {tries > 2 ? "  ·  yes is the one that stays" : ""}
          </p>
          <button
            type="button"
            data-testid="yes-date"
            onClick={onYes}
            className={`h-14 w-full rounded-full bg-sapphire text-lg font-medium text-pearl ${
              tries > 0 ? "pulse-yes" : "lift"
            }`}
          >
            yes
          </button>
          <p className="mt-3 mb-1 text-center text-xs tracking-wide text-navy">
            fair warning, claire — no has trust issues 💨
          </p>
        </div>
      </main>
    </div>
  );
}

function Countdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts =
    now === null
      ? [
          { n: "—", label: "days" },
          { n: "—", label: "hrs" },
          { n: "—", label: "min" },
          { n: "—", label: "sec" },
        ]
      : (() => {
          const diff = Math.max(0, SHOWTIME.getTime() - now);
          const days = Math.floor(diff / 86400000);
          const hours = Math.floor((diff % 86400000) / 3600000);
          const mins = Math.floor((diff % 3600000) / 60000);
          const secs = Math.floor((diff % 60000) / 1000);
          return [
            { n: String(days), label: "days" },
            { n: String(hours), label: "hrs" },
            { n: String(mins), label: "min" },
            { n: String(secs), label: "sec" },
          ];
        })();

  return (
    <div className="grid grid-cols-4 gap-2">
      {parts.map((part) => (
        <div key={part.label} className="rounded-2xl bg-pearl py-3 text-center">
          <p className="font-display text-3xl leading-none text-navy">{part.n}</p>
          <p className="mt-1 text-xs tracking-widest text-sapphire">{part.label}</p>
        </div>
      ))}
    </div>
  );
}

function Story() {
  const [sealed, setSealed] = useState(false);
  const ticketRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sealed) return;
    ticketRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sealed]);

  return (
    <main data-testid="story" className="min-h-dvh bg-ice">
      <div className="mx-auto min-h-dvh max-w-md bg-pearl px-6 pt-12 pb-20">
        <div className="enter flex justify-end">
          <MusicButton />
        </div>
        <p className="enter mt-4 text-center text-xs font-medium tracking-widest text-sapphire">
          FOR CLAIRE
        </p>
        <h1 className="enter mt-3 text-center font-display text-6xl italic leading-none text-navy">
          you said yes.
        </h1>
        <p className="enter mt-4 text-center text-base leading-relaxed text-navy">
          good. the other button was never going to cooperate. 💙
        </p>
        <p className="mt-3 text-center text-2xl" aria-hidden="true">
          {RIBBON.slice(0, 8).join(" ")}
        </p>

        <p className="enter mt-10 font-display text-4xl italic leading-tight text-navy">okay. hi.</p>
        <p className="mt-4 text-lg font-light leading-relaxed text-navy">
          i made you a whole page because a normal text felt too small, and saying it out loud
          might make me forget the good parts.
        </p>
        <p className="mt-4 text-lg font-light leading-relaxed text-navy">
          so here is the part i actually wanted to say.
        </p>

        <article className="enter mt-8 rounded-3xl bg-navy p-6 text-pearl lift">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-sapphire text-pearl">
              <Clapperboard className="size-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-3xl italic">the only plan</h2>
          </div>
          <p className="mt-4 text-base font-light leading-relaxed text-pearl">
            december 16. avengers: doomsday. i save the seats, and we walk in together.
            that is the whole idea. i just want it to be you. 🎬 💙
          </p>
          <p className="mt-3 text-2xl" aria-hidden="true">
            ✨ 🤍 🎬 💫
          </p>
        </article>

        <section className="mt-10 rounded-3xl border border-mist bg-pearl p-6 lift">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-ice text-sapphire">
              <Clapperboard className="size-5" aria-hidden="true" />
            </span>
            <p className="text-xs font-medium tracking-widest text-sapphire">THE ACTUAL ASK</p>
          </div>
          <h2 className="mt-5 font-display text-4xl italic leading-tight text-navy">
            claire, be my girlfriend.
          </h2>
          <p className="mt-4 text-lg font-light leading-relaxed text-navy">
            not just for a night. for the sleeping-in, the hanging-out, the nothing-plans. and to
            start, come see avengers: doomsday with me.
          </p>
          <p className="mt-4 text-lg font-light leading-relaxed text-navy">
            wednesday, december 16. evening showing. we can watch the whole thing, or we can do your
            version and nap through the second half. i will still call it a date. 🎬 😴
          </p>
          <button
            type="button"
            data-testid="yes-girlfriend"
            disabled={sealed}
            onClick={() => setSealed(true)}
            className="mt-6 h-14 w-full rounded-full bg-sapphire text-lg font-medium text-pearl lift disabled:opacity-90"
          >
            {sealed ? "you're my girlfriend 💙" : "yes, i'll be yours"}
          </button>
          <p className="mt-3 text-center text-2xl" aria-hidden="true">
            💙 ✨ 🤍 🎬 💫
          </p>
        </section>

        {sealed ? (
          <section ref={ticketRef} data-testid="ticket" className="enter mt-8 scroll-mt-6">
            <div className="rounded-3xl bg-ice p-4">
              <div className="relative overflow-hidden rounded-3xl bg-pearl px-6 py-7">
                <span className="absolute top-28 -left-3 size-6 rounded-full bg-ice" aria-hidden="true" />
                <span className="absolute top-28 -right-3 size-6 rounded-full bg-ice" aria-hidden="true" />
                <div className="flex items-center justify-between text-xs font-medium tracking-widest text-sapphire">
                  <span>ADMIT ONE</span>
                  <span>💙 🎬</span>
                </div>
                <h2 className="mt-6 font-display text-5xl italic leading-none text-navy">
                  movie night
                </h2>
                <p className="mt-2 font-display text-2xl italic text-sapphire">december 16</p>
                <dl className="mt-6 space-y-3 border-t border-dashed border-mist pt-5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy">who</dt>
                    <dd className="font-medium text-navy">claire + me</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy">seat</dt>
                    <dd className="font-medium text-navy">side by side</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy">film</dt>
                    <dd className="font-medium text-navy">avengers: doomsday</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy">showing</dt>
                    <dd className="font-medium text-navy">evening</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy">title</dt>
                    <dd className="font-medium text-sapphire">girlfriend</dd>
                  </div>
                </dl>
                <p className="mt-6 text-center text-sm leading-relaxed text-navy">
                  wear the blue ones if you feel like it. pajamas are also a valid choice. 😴 💎
                </p>
              </div>
            </div>

            <p className="mt-8 text-center font-display text-3xl italic text-navy">
              until the lights go down
            </p>
            <div className="mt-4">
              <Countdown />
            </div>
            <p className="mt-8 text-center text-2xl leading-loose" aria-hidden="true">
              💙 ✨ 😴 🌙 🤍 💎 🎬 ☁️ 🧸 💫
            </p>
            <p className="mt-2 text-center text-sm text-navy">
              i'll be there early. you just have to show up. 🤍
            </p>
          </section>
        ) : null}
      </div>
    </main>
  );
}

export function Invite() {
  const [step, setStep] = useState<"ask" | "story">("ask");

  useEffect(() => bindMusicUnlock(), []);

  if (step === "ask") return <AskScreen onYes={() => setStep("story")} />;
  return <Story />;
}
