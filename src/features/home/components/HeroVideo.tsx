import { useEffect, useRef, useState } from "react";
import { BatteryFull, Nfc, RotateCcw, Signal, Wifi } from "lucide-react";

const CARD_UID = import.meta.env.VITE_DEMO_CARD_UID;

const CARD_URL = `/card/${encodeURIComponent(CARD_UID)}`;

const VIEWPORT_WIDTH = 390;
const VIEWPORT_HEIGHT = 844;

type Stage = "waiting" | "scanning" | "opened";

export default function HeroVideo() {
  const screenRef = useRef<HTMLDivElement>(null);

  const [stage, setStage] = useState<Stage>("waiting");
  const [scale, setScale] = useState(1);

  const opened = stage === "opened";

  // Scale the real mobile viewport to the 3D phone.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;

    const updateScale = () => {
      const width = screen.clientWidth;

      setScale(width / VIEWPORT_WIDTH);
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);
    observer.observe(screen);

    return () => observer.disconnect();
  }, []);

  // Run NFC animation once.
  useEffect(() => {
    if (stage !== "waiting") return;

    const scanTimer = window.setTimeout(() => {
      setStage("scanning");
    }, 1200);

    return () => window.clearTimeout(scanTimer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "scanning") return;

    const openTimer = window.setTimeout(() => {
      setStage("opened");
    }, 1900);

    return () => window.clearTimeout(openTimer);
  }, [stage]);

  const replay = () => {
    setStage("waiting");
  };

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[650px] overflow-hidden rounded-[30px] bg-[#f5f3ef] shadow-[0_24px_80px_rgba(20,20,20,.08)]"
      aria-label="Интерактивна 3D демонстрация на TURITECH NFC визитка"
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[78%] w-[78%] rounded-full bg-[#fff8e7]" />
      </div>

      <div className="pointer-events-none absolute bottom-[10%] left-1/2 h-[9%] w-[50%] -translate-x-1/2 rounded-full bg-black/10 blur-2xl" />

      {/* 3D scene */}
      <div
        className="relative flex h-full w-full items-center justify-center"
        style={{ perspective: "1400px" }}
      >
        {/* Phone */}
        <div
          className="relative z-10 aspect-[390/844] h-[80%] rounded-[clamp(24px,4vw,44px)] border-[6px] border-[#111] bg-[#111] shadow-[14px_24px_40px_rgba(0,0,0,.24)] transition-transform duration-1000"
          style={{
            transform:
              stage === "scanning"
                ? "rotateY(-7deg) rotateX(3deg)"
                : "rotateY(-3deg) rotateX(2deg)",
          }}
        >
          <div
            ref={screenRef}
            className="relative h-full w-full overflow-hidden rounded-[clamp(19px,3.5vw,36px)] bg-white"
          >
            {/* Lock screen */}
            <div
              className={`absolute inset-0 z-10 overflow-hidden transition-opacity duration-700 ${
                opened ? "pointer-events-none opacity-0" : "opacity-100"
              }`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,#b56a2d_0%,#49302d_35%,#101820_75%)]" />

              <div className="absolute left-0 right-0 top-[12%] text-center text-white">
                <p className="text-[clamp(8px,1vw,12px)]">Дигитална визитка</p>

                <p className="mt-1 text-[clamp(32px,5vw,62px)] font-light leading-none">
                  10:24
                </p>
              </div>

              {/* NFC notification */}
              <div
                className={`absolute left-[5%] right-[5%] top-[43%] rounded-xl bg-white/95 p-3 shadow-xl transition-all duration-500 ${
                  stage === "scanning"
                    ? "translate-y-0 opacity-100"
                    : "translate-y-4 opacity-0"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black text-white">
                    <Nfc size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[clamp(8px,1vw,12px)] font-bold">
                      TURITECH
                    </p>

                    <p className="text-[clamp(7px,.85vw,11px)] leading-tight text-neutral-600">
                      Отвори дигиталната визитка
                    </p>
                  </div>
                </div>
              </div>

              {/* Status bar */}
              <div className="absolute left-[8%] right-[8%] top-3 flex items-center justify-between text-white">
                <span className="text-[10px] font-semibold">10:24</span>

                <div className="flex items-center gap-1">
                  <Signal size={11} />
                  <Wifi size={11} />
                  <BatteryFull size={13} />
                </div>
              </div>
            </div>

            {/* Real interactive PublicCardPage */}
            <div
              className={`absolute inset-0 overflow-hidden bg-white transition-opacity duration-700 ${
                opened ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <iframe
                src={CARD_URL}
                title="Интерактивна TURITECH дигитална визитка"
                className="absolute left-0 top-0 block border-0"
                width={VIEWPORT_WIDTH}
                height={VIEWPORT_HEIGHT}
                style={{
                  width: VIEWPORT_WIDTH,
                  height: VIEWPORT_HEIGHT,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
                loading="eager"
              />
            </div>

            {/* Dynamic island */}
            <div className="pointer-events-none absolute left-1/2 top-[7px] z-30 h-[15px] w-[31%] -translate-x-1/2 rounded-full bg-black shadow-sm" />
          </div>

          {/* Side button */}
          <div className="pointer-events-none absolute -right-[8px] top-[25%] h-[13%] w-[3px] rounded-r bg-[#555]" />
        </div>

        {/* TURITECH NFC card */}
        <div
          className="pointer-events-none absolute z-20 aspect-[1.58] w-[39%] rounded-[clamp(8px,1.4vw,16px)] border border-white/10 bg-[linear-gradient(135deg,#282828,#090909_65%,#242424)] p-[4%] text-white shadow-[12px_20px_35px_rgba(0,0,0,.35)] transition-all ease-in-out"
          style={{
            transform:
              stage === "waiting"
                ? "translate(-88%,55%) rotateY(-22deg) rotateZ(-13deg)"
                : stage === "scanning"
                  ? "translate(-25%,10%) rotateY(-12deg) rotateZ(-5deg) scale(.92)"
                  : "translate(110%,85%) rotateY(25deg) rotateZ(12deg) scale(.8)",
            opacity: opened ? 0 : 1,
          }}
        >
          <div className="flex h-full flex-col items-center justify-between">
            <div className="text-center">
              <div className="text-[clamp(13px,2.3vw,27px)] font-black tracking-[-.08em] text-[#d6b17b]">
                T
              </div>

              <div className="text-[clamp(7px,1.25vw,15px)] font-extrabold tracking-[.12em]">
                TURITECH
              </div>
            </div>

            <div className="flex items-center gap-1 text-[clamp(6px,.8vw,10px)] font-semibold tracking-widest text-[#d6b17b]">
              <Nfc size={14} />
              NFC
            </div>
          </div>
        </div>

        {/* NFC pulse */}
        {stage === "scanning" && (
          <div className="pointer-events-none absolute left-[48%] top-[37%] z-30">
            <span className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-orange-400/70" />
          </div>
        )}
      </div>

      {/* Replay button */}
      <div className="absolute bottom-3 left-0 right-0 z-30 flex justify-center">
        {opened ? (
          <button
            type="button"
            onClick={replay}
            className="inline-flex items-center gap-2 rounded-full border border-[#e5e5e2] bg-white/95 px-4 py-2 text-xs font-semibold text-[#333] shadow-sm transition hover:bg-white"
          >
            <RotateCcw size={14} />
            Повтори NFC
          </button>
        ) : (
          <span className="text-[11px] font-medium text-neutral-500">
            Докосни. Отвори. Сподели.
          </span>
        )}
      </div>
    </div>
  );
}
