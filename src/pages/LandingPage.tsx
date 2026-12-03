import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Check } from "lucide-react";
import LogoTile from "@/components/LogoTile";
import Shape from "@/components/Shape";
import { spatialQrSvg } from "@/lib/spatial/qr";

// Photos chosen by Helgi from Unsplash (3 Dec 2026), resized to 2000 px. Credits in the footer.
import imgHero from "@/assets/landing/jakub-zerdzicki-mUIQGiXddOU.jpg";
import imgSheet from "@/assets/landing/markus-spiske-IqVqS1V1ch8.jpg";
import imgUpload from "@/assets/landing/howard-bouchevereau-S2r2Ex8jv2o.jpg";
import imgPaper from "@/assets/landing/kelly-sikkema-N3o-leQyFsI.jpg";
import imgTable from "@/assets/landing/rawkkim-H51AazcA_xI.jpg";
import imgPhone from "@/assets/landing/pixelcraft-pro-FM8elrA4pAU.jpg";
import imgRoom from "@/assets/landing/jakub-zerdzicki-Sj2Z2WVhhfc.jpg";
import imgKitchen from "@/assets/landing/prydumano-design-Xx02G9SYjlY.jpg";
import imgSamples from "@/assets/landing/jonathan-borba-naeWaAYdKUg.jpg";
import imgWood from "@/assets/landing/caroline-badran-S8Nns16S24g.jpg";
import imgHome from "@/assets/landing/julia-K-ndOjMfxKs.jpg";

/**
 * Front page (3 Dec 2026, second version). Sections, order and Danish copy follow
 * the wireframe "Felles AR — Wireframe af forsiden" (GTM 4, version 1).
 *
 * Each section is one screen on desktop (see `.screen` in index.css) and reveals
 * with a small animation when it enters. Below 1024 px the sections stack.
 * Every section follows one pattern (Helgi, 3 Dec: "05 og 07 er rigtig gode"):
 * white ground, text on one side, and one soft colour shape that sits partly
 * behind a photo or a row of glass cards. The page locks to one section per scroll.
 * The sheet's narrow label with a large number stays.
 *
 * PLACEHOLDERS — replace before going live:
 *  - The demo QR points at this page; the demo model does not exist yet.
 *  - Own story, contact mail, CVR and three FAQ answers are marked [ … ].
 *  - The waitlist form is not connected to anything.
 */

const SUB_NAME = "Archi AR · til arkitekter og indretningsarkitekter";
/** Where the contact form's messages go (set as the form notification in Netlify) and the fallback if sending fails. */
const CONTACT_MAIL = "hi@helgi.dk";
/** Fallback: opens the visitor's mail program with the subject "Felles AR". */
const CONTACT_HREF = `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent("Felles AR")}`;
const CREDITS =
  "Jakub Żerdzicki, Markus Spiske, Howard Bouchevereau, Kelly Sikkema, Rawkkim, Pixelcraft Pro, Prydumano Design, Jonathan Borba, Caroline Badran og Julia";

type Tone = "paper" | "white";
const TONE_BG: Record<Tone, string> = { paper: "bg-paper", white: "bg-card" };

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** Soft surfaces: glass cards and photos with a soft shadow and round corners. */
const soft = "shadow-[0_28px_60px_-30px_rgba(20,24,31,0.38)]";
const glass = `rounded-3xl border border-white/70 bg-white/75 backdrop-blur-xl backdrop-saturate-150 ${soft}`;

/* ── Parts ─────────────────────────────────────────────────────────────────── */

/**
 * One screen. Marks itself `data-inview` the first time it enters, which starts the motion inside.
 */
const Screen = ({ id, tone = "white", children }: { id?: string; tone?: Tone; children: ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Already on screen at load (the first section), or no observer: show at once.
    if (!("IntersectionObserver" in window) || el.getBoundingClientRect().top < window.innerHeight * 0.85) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} id={id} data-inview={inView} className={`screen relative flex flex-col overflow-hidden text-foreground ${TONE_BG[tone]}`}>
      <div className="relative mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center px-5 pb-12 pt-24 sm:px-8 lg:px-12 lg:pb-14 lg:pt-28">
        {children}
      </div>
    </section>
  );
};

/** The sheet's header: a narrow label and a large number. */
const SheetLabel = ({ number, children, numberClass = "text-primary" }: { number: string; children: ReactNode; numberClass?: string }) => (
  <p className="reveal flex items-baseline gap-3">
    <span className="label-narrow text-sm sm:text-base">{children}</span>
    <span className={`text-4xl font-semibold leading-none tabular-nums sm:text-5xl ${numberClass}`}>{number}</span>
  </p>
);

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full border border-foreground/10 bg-white/70 px-4 py-1.5 text-sm font-semibold shadow-[0_8px_20px_-12px_rgba(20,24,31,0.35)] backdrop-blur-xl">
    {children}
  </span>
);

const Placeholder = ({ children }: { children: ReactNode }) => (
  <span className="rounded bg-foreground/10 px-1.5 py-0.5 font-semibold">{children}</span>
);

const H2 = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`reveal text-[clamp(2rem,3.3vw,3.4rem)] font-semibold leading-[1.06] tracking-tight ${className}`} style={delay(80)}>
    {children}
  </h2>
);

const cta = "h-12 rounded-full px-7 text-base shadow-[0_14px_30px_-14px_hsl(var(--primary))]";

/* ── Content ───────────────────────────────────────────────────────────────── */

const steps = [
  {
    title: "Upload din model",
    text: "Gem som GLB fra dit 3D-program, så det er dit eget indretningsforslag, kunden ser.",
    img: imgUpload,
    alt: "En bærbar computer på et bord i et lyst rum",
    tile: "bg-primary text-primary-foreground",
  },
  {
    title: "Print QR-arket",
    text: "Print i 100 %, så modellen står i rigtig målestok på tegningen.",
    img: imgPaper,
    alt: "Et ark papir på et bord med penne omkring, med QR-koden lagt ind",
    tile: "bg-felles-yellow text-foreground",
  },
  {
    title: "Læg det på bordet",
    text: "Kunden scanner med sit kamera, så I er i gang med ét tryk.",
    img: imgTable,
    alt: "To hænder holder en telefon, der viser et rum",
    tile: "bg-felles-red text-white",
  },
];

const reasons = [
  {
    title: "Ingen app",
    text: "Åbner i telefonens kamera, så din kunde ikke skal hente noget, og du slipper for at være IT-support.",
    img: imgPhone,
    alt: "Hænder, der holder en telefon",
  },
  {
    title: "Står fast i målestok",
    text: "Modellen er låst til QR-koden, så I kan gå rundt om den og pege, som ved en fysisk model.",
    img: imgRoom,
    alt: "En hånd holder en telefon op foran et rum, og skærmen viser rummet",
  },
  {
    title: "Din egen model",
    text: "Du uploader selv, så det er dit forslag og ikke en skabelon.",
    img: imgKitchen,
    alt: "Et køkken med grønne skabe og træ",
  },
];

const faq: { q: string; a: ReactNode }[] = [
  { q: "Skal min kunde hente en app?", a: "Nej. Modellen åbner i telefonens kamera, så din kunde er i gang med ét tryk." },
  { q: "Hvilke telefoner virker det på?", a: "iPhone med Safari og Android med Chrome." },
  {
    q: "Hvilke 3D-programmer og filtyper kan jeg bruge?",
    a: "Du uploader en GLB-fil, som du gemmer fra dit 3D-program. Til Rhino findes der et plugin.",
  },
  { q: "Hvem kan se min model?", a: <Placeholder>[SVAR MANGLER]</Placeholder> },
  { q: "Hvad hvis der ikke er net på mødet?", a: <Placeholder>[SVAR MANGLER]</Placeholder> },
  {
    q: "Hvad koster det?",
    a: "Tre modeller i målestok på bord og væg er gratis. Fuld størrelse koster €15 pr. model og er på vej.",
  },
  { q: "Hvornår kommer fuld størrelse?", a: <Placeholder>[SVAR MANGLER]</Placeholder> },
];

const LandingPage = () => {
  const [mail, setMail] = useState("");
  const [contact, setContact] = useState<"idle" | "sending" | "sent" | "error">("idle");

  // The contact form is a Netlify form: it is registered from public/__forms.html at
  // deploy time and posted there as URL-encoded fields (JSON is not accepted).
  const sendContact = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const body = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string") body.append(key, value);
    });
    setContact("sending");
    try {
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!res.ok) throw new Error(`Form post failed: ${res.status}`);
      form.reset();
      setContact("sent");
    } catch (err) {
      console.error("[LandingPage] contact form failed:", err);
      setContact("error");
    }
  };
  // Placeholder: the round QR in the locked design, pointing at this page until the demo model exists.
  const demoQr = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(spatialQrSvg(`${window.location.origin}/`, "round"))}`,
    [],
  );

  // Screen-by-screen snapping belongs to this page only. The page is Danish, while
  // index.html says lang="en" (the client-facing AR viewer is still English).
  useEffect(() => {
    const root = document.documentElement;
    const lang = root.lang;
    root.classList.add("landing-snap");
    root.lang = "da";
    return () => {
      root.classList.remove("landing-snap");
      root.lang = lang;
    };
  }, []);

  return (
    <div className="bg-card text-foreground">
      {/* 1 · Top bar: white glass */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-foreground/5 bg-white/90 shadow-[0_10px_40px_-18px_rgba(20,24,31,0.28)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-6 px-5 py-3 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-3">
            <LogoTile size={40} />
            <span className="leading-tight">
              <span className="block whitespace-nowrap text-lg font-semibold">Felles AR</span>
              <span className="label-narrow hidden text-[11px] text-foreground/70 sm:block">{SUB_NAME}</span>
            </span>
          </Link>
          <div className="flex items-center gap-x-4 text-[15px] sm:gap-x-6">
            <a href="#virker" className="hidden hover:underline md:inline">Sådan virker det</a>
            <a href="#pris" className="hidden hover:underline md:inline">Pris</a>
            <a href="#svar" className="hidden hover:underline md:inline">Spørgsmål</a>
            <a href="#kontakt" className="hidden hover:underline md:inline">Kontakt</a>
            <Link to="/auth" className="whitespace-nowrap hover:underline">Log ind</Link>
            <Button asChild className="h-11 whitespace-nowrap rounded-full px-5">
              <Link to="/auth">Prøv gratis</Link>
            </Button>
          </div>
        </div>
      </nav>

      <main>
        {/* 2 · Top: hook and action */}
        <Screen>
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-6">
              <SheetLabel number="01">Præsentation</SheetLabel>
              <h1 className="reveal text-[clamp(2.5rem,4.5vw,4.6rem)] font-semibold leading-[1.03] tracking-tight" style={delay(80)}>
                Din kunde kan ikke læse plantegningen. Vis modellen i stedet.
              </h1>
              <p className="reveal max-w-xl text-lg leading-relaxed text-foreground/80 sm:text-xl" style={delay(160)}>
                Upload din 3D-model, print en QR-kode, og lad kunden se indretningsforslaget på bordet med sin egen
                telefon.
              </p>
              <div className="reveal flex flex-wrap items-center gap-x-6 gap-y-3" style={delay(240)}>
                <Button asChild className={cta}>
                  <Link to="/auth">Prøv gratis med 3 modeller</Link>
                </Button>
                <a href="#virker" className="text-base underline underline-offset-4">Se hvordan det virker</a>
              </div>
              <p className="reveal text-sm text-foreground/70" style={delay(300)}>Ingen app. Intet betalingskort.</p>
            </div>
            <div className="relative mx-auto w-full max-w-xl lg:col-span-6 lg:max-w-none">
              <Shape className="-right-6 -top-8 h-3/4 w-3/4 bg-primary lg:-right-10" from="-40px, 40px" />
              <img
                src={imgHero}
                alt="En hånd holder en telefon op over et bord, og skærmen viser rummet med en indretning"
                className={`reveal-img relative aspect-[3/2] w-full rounded-3xl object-cover ${soft}`}
                style={delay(120)}
              />
              <div className="reveal absolute -bottom-12 -left-4 lg:-left-12" style={delay(600)}>
                <div className={`floaty p-3 ${glass}`}>
                  <img src={demoQr} alt="" className="h-28 w-28 rounded-full sm:h-36 sm:w-36" />
                </div>
              </div>
              <div className="reveal absolute -top-5 left-6" style={delay(720)}>
                <div className={`flex items-baseline gap-2 px-4 py-2 ${glass} !rounded-full`}>
                  <span className="label-narrow text-xs text-foreground/70">Bord</span>
                  <span className="text-sm font-semibold tabular-nums">1:50</span>
                </div>
              </div>
            </div>
          </div>
        </Screen>

        {/* 3 · Try it yourself */}
        <Screen>
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-fit">
                <Shape className="-bottom-8 -left-8 h-2/3 w-3/4 bg-felles-yellow lg:-left-12" from="40px, -40px" />
                <div className={`reveal-img relative aspect-[2/3] h-[min(62svh,600px)] max-w-full overflow-hidden rounded-3xl ${soft}`} style={delay(120)}>
                  <img src={imgSheet} alt="Et ark papir på et skrivebord, med QR-koden lagt ind på arket" className="h-full w-full object-cover" />
                  {/* The QR laid onto the blank sheet in the photo. */}
                  <img
                    src={demoQr}
                    alt=""
                    className="absolute left-[51.5%] top-[59.5%] w-[42%] -translate-x-1/2 -translate-y-1/2 -rotate-[17deg] rounded-full mix-blend-multiply"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-6 lg:col-span-7">
              <SheetLabel number="02">Prøv det selv</SheetLabel>
              <H2>Prøv det selv på 20 sekunder</H2>
              <p className="reveal max-w-xl text-lg leading-relaxed text-foreground/80 sm:text-xl" style={delay(160)}>
                Scan koden med din telefon, og se en bolig stå på dit eget bord. Det er præcis det, din kunde oplever.
              </p>
              <div className="reveal flex flex-wrap gap-2" style={delay(240)}>
                <Pill>1 Scan</Pill>
                <Pill>2 Tillad kamera</Pill>
                <Pill>3 Sigt på arket</Pill>
              </div>
              <p className="reveal text-sm text-foreground/70" style={delay(300)}>
                Print demo-arket (PDF) · <Placeholder>[DEMO-MODEL OG ARK MANGLER]</Placeholder>
              </p>
            </div>
          </div>
        </Screen>

        {/* 4 · How it works */}
        <Screen id="virker">
          <div className="space-y-9">
            <div className="space-y-5">
              <SheetLabel number="03">Sådan virker det</SheetLabel>
              <H2>Fra din model til kundens bord i tre trin</H2>
            </div>
            <div className="relative">
              <Shape className="-right-6 -top-8 h-48 w-3/5 bg-felles-red md:h-3/5 md:w-2/5 lg:-right-10" from="-40px, 40px" />
              <ol className="relative grid gap-5 md:grid-cols-3">
                {steps.map((step, i) => (
                  <li key={step.title} className="reveal" style={delay(160 + i * 110)}>
                    <div className={`lift flex h-full flex-col overflow-hidden ${glass}`}>
                      <div className="relative aspect-[3/2] overflow-hidden [@media(max-height:780px)]:aspect-[2/1]">
                        <img src={step.img} alt={step.alt} loading="lazy" className="h-full w-full object-cover" />
                        {i === 1 && (
                          <img
                            src={demoQr}
                            alt=""
                            className="absolute left-[52%] top-[45%] w-[27%] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-multiply [@media(max-height:780px)]:w-[20%]"
                          />
                        )}
                        <span className={`absolute left-0 top-0 flex h-14 w-14 items-center justify-center rounded-br-3xl text-2xl font-semibold tabular-nums ${step.tile}`}>
                          {i + 1}
                        </span>
                      </div>
                      <div className="space-y-2 p-5 lg:p-6">
                        <h3 className="text-xl font-semibold lg:text-2xl">{step.title}</h3>
                        <p className="text-foreground/80">{step.text}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Screen>

        {/* 5 · Three reasons */}
        <Screen>
          <div className="space-y-8">
            <SheetLabel number="04">Tre grunde</SheetLabel>
            <div className="relative">
              <Shape className="-left-6 -top-8 h-48 w-3/5 bg-primary md:h-3/5 md:w-2/5 lg:-left-10" from="40px, 40px" />
              <div className="relative grid gap-5 md:grid-cols-3">
                {reasons.map((r, i) => (
                  <div key={r.title} className="reveal" style={delay(120 + i * 110)}>
                    <div className={`lift flex h-full flex-col overflow-hidden ${glass}`}>
                      <img src={r.img} alt={r.alt} loading="lazy" className="aspect-[4/3] w-full object-cover [@media(max-height:780px)]:aspect-[16/9]" />
                      <div className="flex-1 space-y-2 p-5 lg:p-6">
                        <h3 className="text-xl font-semibold lg:text-2xl">{r.title}</h3>
                        <p className="text-foreground/80">{r.text}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Screen>

        {/* 6 · Contact */}
        <Screen id="kontakt">
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-6 lg:col-span-7">
              <SheetLabel number="05">Kontakt</SheetLabel>
              <H2>Skriv direkte til mig</H2>
              <p className="reveal max-w-xl text-lg leading-relaxed text-foreground/80 sm:text-xl" style={delay(160)}>
                Felles AR er bygget af en indretningsarkitekt. Har du spørgsmål, eller ønsker du en fuld prøve, kan
                du skrive til mig via kontaktformularen.
              </p>
              <div className="reveal" style={delay(240)}>
                <div className={`max-w-xl p-5 lg:p-6 ${glass}`}>
                  {contact === "sent" ? (
                    <div role="status" className="flex items-start gap-4 py-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xl font-semibold">Tak. Din besked er sendt.</p>
                        <p className="text-foreground/80">Jeg svarer dig på mail.</p>
                      </div>
                    </div>
                  ) : (
                    <form name="kontakt" method="POST" onSubmit={sendContact} className="space-y-4">
                      <input type="hidden" name="form-name" value="kontakt" />
                      <input type="hidden" name="subject" value="Felles AR" />
                      {/* Honeypot: people never see or fill this field. */}
                      <p hidden>
                        <input name="bot-field" tabIndex={-1} autoComplete="off" />
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="kontakt-navn">Navn</Label>
                          <Input id="kontakt-navn" name="name" required autoComplete="name" className="h-12 text-base md:text-base" />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="kontakt-mail">E-mail</Label>
                          <Input id="kontakt-mail" name="email" type="email" required autoComplete="email" className="h-12 text-base md:text-base" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="kontakt-besked">Besked</Label>
                        <Textarea id="kontakt-besked" name="message" required rows={3} className="min-h-[96px] text-base" />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                        <Button type="submit" className={cta} disabled={contact === "sending"}>
                          {contact === "sending" ? "Sender…" : "Send besked"}
                        </Button>
                        {contact === "error" && (
                          <p role="alert" className="text-sm text-destructive">
                            Beskeden blev ikke sendt. Prøv igen, eller skriv til{" "}
                            <a href={CONTACT_HREF} className="font-semibold underline underline-offset-4">{CONTACT_MAIL}</a>.
                          </p>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-fit">
                <Shape className="-right-8 -top-8 h-2/3 w-3/4 bg-felles-red lg:-right-14" from="-40px, 40px" />
                <img
                  src={imgSamples}
                  alt="Hænder, der vælger mellem stofprøver og materialer på et bord"
                  loading="lazy"
                  className={`reveal-img relative aspect-[4/5] h-[min(62svh,600px)] max-w-full rounded-3xl object-cover ${soft}`}
                  style={delay(140)}
                />
              </div>
            </div>
          </div>
        </Screen>

        {/* 7 · Price */}
        <Screen id="pris">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-4">
              <SheetLabel number="06">Pris</SheetLabel>
              <H2>Prøv det på et rigtigt møde, før du betaler noget</H2>
            </div>
            <div className="relative lg:col-span-8">
              <Shape className="-left-6 -top-8 h-40 w-3/5 bg-felles-yellow md:-bottom-10 md:top-auto md:h-3/4 lg:-left-10" from="40px, -40px" />
              <div className="relative grid gap-5 md:grid-cols-2">
                <div className="reveal" style={delay(160)}>
                  <div className={`lift flex h-full flex-col gap-3 p-6 lg:p-8 ${glass}`}>
                    <h3 className="text-2xl font-semibold lg:text-3xl">Gratis</h3>
                    <p className="text-lg">Bord og væg, i målestok.</p>
                    <p className="text-lg">3 modeller.</p>
                    <p className="text-lg">Ingen app for kunden.</p>
                    <Button asChild className={`${cta} mt-3 self-start`}>
                      <Link to="/auth">Prøv gratis</Link>
                    </Button>
                  </div>
                </div>
                <div className="reveal" style={delay(270)}>
                  <div className={`lift flex h-full flex-col gap-3 p-6 lg:p-8 ${glass}`}>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-2xl font-semibold lg:text-3xl">Fuld størrelse</h3>
                      <span className="label-narrow rounded-full bg-felles-red px-3 py-1 text-xs text-white">På vej</span>
                    </div>
                    <p className="text-lg">Se forslaget 1:1 i selve rummet.</p>
                    <p className="text-lg">€15 pr. model.</p>
                    <form
                      className="mt-3 space-y-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        toast({ title: "Ventelisten er ikke sat op endnu", description: "Formularen er en pladsholder." });
                      }}
                    >
                      <label htmlFor="venteliste" className="text-sm text-foreground/75">Få besked, når det er klar</label>
                      <div className="flex flex-wrap gap-2">
                        <Input
                          id="venteliste"
                          type="email"
                          required
                          value={mail}
                          onChange={(e) => setMail(e.target.value)}
                          placeholder="din@mail.dk"
                          className="h-12 min-w-[160px] flex-1 rounded-full border-foreground/15 bg-white/80 px-5 text-base"
                        />
                        <Button type="submit" className="h-12 rounded-full bg-foreground px-6 text-base text-background hover:bg-foreground/90">
                          Skriv mig op
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Screen>

        {/* 8 · Questions and answers */}
        <Screen id="svar">
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-6 lg:col-span-7">
              <SheetLabel number="07">Spørgsmål og svar</SheetLabel>
              <H2>Det, de fleste spørger om</H2>
              <div className="reveal border-t border-foreground/15" style={delay(160)}>
                {faq.map((item) => (
                  <details key={item.q} className="group border-b border-foreground/15">
                    <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="text-2xl font-normal leading-none transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
                    </summary>
                    <p className="pb-4 text-foreground/80">{item.a}</p>
                  </details>
                ))}
              </div>
              <p className="reveal text-sm text-foreground/70" style={delay(220)}>
                Guiden "Kom i gang" · <Placeholder>[MANGLER]</Placeholder>
              </p>
            </div>
            <div className="hidden lg:col-span-5 lg:block">
              <div className="relative mx-auto w-fit">
                <Shape className="-bottom-8 -right-14 h-1/2 w-3/4 bg-primary" from="-40px, -40px" />
                <img
                  src={imgWood}
                  alt="Et smalt køkken med buede skabe i træ"
                  loading="lazy"
                  className={`reveal-img relative aspect-[2/3] h-[min(66svh,640px)] max-w-full rounded-3xl object-cover ${soft}`}
                  style={delay(140)}
                />
              </div>
            </div>
          </div>
        </Screen>

        {/* 9 · Closing */}
        <Screen>
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-7 lg:col-span-7">
              <SheetLabel number="08">Kom i gang</SheetLabel>
              <H2 className="!text-[clamp(2.3rem,4vw,4.2rem)]">Sæt indretningsforslaget på kundens bord.</H2>
              <div className="reveal flex flex-wrap items-center gap-x-6 gap-y-3" style={delay(180)}>
                <Button asChild className={cta}>
                  <Link to="/auth">Prøv gratis med 3 modeller</Link>
                </Button>
                <span className="text-foreground/70">Ingen app. Intet betalingskort.</span>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative mx-auto w-fit">
                <Shape className="-left-8 -top-8 h-1/2 w-3/4 bg-felles-yellow lg:-left-14" from="40px, 40px" />
                <img
                  src={imgHome}
                  alt="Et lyst køkken med trægulv, spisebord og planter"
                  loading="lazy"
                  className={`reveal-img relative aspect-[2/3] h-[min(66svh,640px)] max-w-full rounded-3xl object-cover ${soft}`}
                  style={delay(140)}
                />
              </div>
            </div>
          </div>
        </Screen>
      </main>

      {/* 10 · Footer */}
      <footer className="snap-end border-t border-foreground/10 bg-card text-foreground">
        <div className="mx-auto flex max-w-[1320px] flex-wrap justify-between gap-8 px-5 py-10 text-sm sm:px-8 lg:px-12">
          <div className="space-y-1">
            <div className="flex items-center gap-3 pb-2">
              <LogoTile size={32} />
              <span className="text-base font-semibold">Felles AR</span>
            </div>
            <p className="label-narrow text-[11px] text-foreground/70">{SUB_NAME}</p>
            <p>En del af Felles</p>
            <p>
              User ApS · CVR <Placeholder>[NUMMER]</Placeholder>
            </p>
          </div>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-2">
            <span className="text-foreground/55">Kom i gang</span>
            <span className="text-foreground/55">Eksport fra dit 3D-program</span>
            <span className="text-foreground/55">På mødet</span>
            <a href="#kontakt" className="hover:underline">Kontakt</a>
            <span className="text-foreground/55">Vilkår</span>
            <Link to="/privacy" className="underline underline-offset-4">Privatliv</Link>
          </div>
        </div>
        <p className="mx-auto max-w-[1320px] px-5 pb-8 text-xs text-foreground/60 sm:px-8 lg:px-12">
          Billeder fra Unsplash: {CREDITS}. Grå links fører ingen steder hen endnu.
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
