import { Suspense, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Download, FileText, MoreVertical, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { getMarkerColor, normalizeMarkerData } from "@/lib/markerTypes";
import { lazyWithReload } from "@/lib/staleDeploy";
// Track A — lazy-load the 3D preview so the dashboard route doesn't pull in
// model-viewer (~400KB) and three.js until ProjectOverview actually mounts.
const ModelStill = lazyWithReload(() => import("@/components/ModelStill"));
import SharePopover from "@/components/SharePopover";
import LogoTile from "@/components/LogoTile";
import Shape from "@/components/Shape";
import { downloadMarkerPDF, downloadAllMarkerPDFs, downloadQrPagePDF } from "@/lib/generateMarkerPDF";
import { downloadSpatialQrPng, downloadSizedQrPng } from "@/lib/spatial/qrExport";
import { spatialQrSvg } from "@/lib/spatial/qr";
import { downloadTabletopPrintSheet } from "@/lib/generateTabletopPDF";
import { buildPublicExperienceUrl } from "@/lib/publicExperienceUrl";
import { MODE_COPY, rotationLabel, toExperienceMode } from "@/lib/modeCopy";

type Project = Tables<"projects">;

interface ProjectOverviewProps {
  project: Project;
  onEdit: () => void;
  onDelete?: () => void;
}

/* ── Sheet parts ─────────────────────────────────────────────────────────────
   The project page borrows the layout of the printed sheet (Felles design
   system v0.4): a header on one centre line, one round element, the name, a
   dotted line with a label, pills for key values and numbered step cards.
   Since 3 Dec 2026 it is drawn with the front page's soft surfaces: a glass
   card with round corners and one colour shape behind it. */

const SheetPill = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-full border border-foreground/10 bg-white/70 px-4 py-2 shadow-soft-sm">
    <span className="label-narrow shrink-0 text-xs text-muted-foreground">{label}</span>
    <span className="truncate text-sm font-semibold tabular-nums">{children}</span>
  </div>
);

const SheetCut = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3" role="presentation">
    <span className="h-0 flex-1 border-t-2 border-dotted border-muted-foreground/60" />
    <span className="label-narrow text-xs text-muted-foreground">{label}</span>
    <span className="h-0 flex-1 border-t-2 border-dotted border-muted-foreground/60" />
  </div>
);

/** Same three colours as the steps on the front page. */
const STEP_TILE = ["bg-primary text-primary-foreground", "bg-felles-yellow text-foreground", "bg-felles-red text-white"];

const SheetStep = ({ n, children }: { n: number; children: ReactNode }) => (
  <li className="flex flex-1 items-center gap-3 rounded-2xl border border-foreground/10 bg-white/70 p-2.5 pr-4 shadow-soft-sm">
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg font-semibold tabular-nums ${STEP_TILE[(n - 1) % 3]}`}>
      {n}
    </span>
    <span className="text-sm font-semibold">{children}</span>
  </li>
);

const ProjectOverview = ({ project, onEdit, onDelete }: ProjectOverviewProps) => {
  const mode = toExperienceMode(project.mode);
  const modeCopy = MODE_COPY[mode];
  const markerData = normalizeMarkerData(project.marker_data);
  const shareUrl = project.share_link ? buildPublicExperienceUrl(project.share_link) : null;

  const fileName = project.model_url?.split("/").pop() || "—";
  const scale = mode === "multipoint" ? "1:1" : project.scale || "1:1";

  // Bord/Væg: show the stored QR, the one the tracking target was made from.
  // Spatial (or no stored file): draw the round QR from the share link.
  const { data: storedQrUrl } = useQuery({
    queryKey: ["project-qr", project.id, project.qr_code_url],
    queryFn: async () => {
      const { data } = await supabase.storage
        .from("project-assets")
        .createSignedUrl(project.qr_code_url!, 300);
      return data?.signedUrl ?? null;
    },
    enabled: !!project.qr_code_url && mode !== "multipoint",
    staleTime: 4 * 60 * 1000,
  });
  const drawnQrSrc = useMemo(
    () => (shareUrl ? `data:image/svg+xml;utf8,${encodeURIComponent(spatialQrSvg(shareUrl, "round"))}` : null),
    [shareUrl],
  );
  const qrSrc = storedQrUrl ?? drawnQrSrc;

  const printSheet = async () => {
    try {
      // Print the QR that the tracking file was compiled from, never a freshly generated one.
      let stored: string | null = null;
      if (project.qr_code_url) {
        const { data } = await supabase.storage
          .from("project-assets")
          .createSignedUrl(project.qr_code_url, 300);
        stored = data?.signedUrl ?? null;
      }
      await downloadTabletopPrintSheet(project.name, shareUrl!, mode === "wall" ? "wall" : "table", stored);
    } catch (err) {
      console.error("[ProjectOverview] print sheet failed:", err);
      toast({ title: "PDF'en kunne ikke laves", variant: "destructive" });
    }
  };

  return (
    <div className="relative">
    <Shape animate="mount" className="-right-6 -top-8 h-64 w-3/5 bg-primary md:w-2/5 lg:-right-10" from="-40px, 40px" />
    <article className="relative space-y-6 rounded-3xl border border-foreground/[0.07] bg-card/90 p-5 shadow-soft backdrop-blur-xl backdrop-saturate-150 sm:p-8">
      {/* Header: label and large value left, logo right, on one centre line. */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="label-narrow text-lg sm:text-xl">{modeCopy.label}</span>
          <span className="text-4xl font-semibold leading-none text-primary tabular-nums sm:text-5xl">{scale}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <LogoTile size={40} />
          <div className="hidden leading-tight sm:block">
            <div className="text-lg font-semibold">Felles AR</div>
            <div className="label-narrow text-xs text-muted-foreground">Archi AR</div>
          </div>
        </div>
      </header>

      {/* The model and the round QR. */}
      <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
        {project.model_url ? (
          <Suspense fallback={<div className="aspect-video w-full animate-pulse rounded-2xl bg-muted" />}>
            <ModelStill projectId={project.id} modelUrl={project.model_url} className="aspect-video w-full !rounded-2xl" />
          </Suspense>
        ) : (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">
            Ingen model endnu
          </div>
        )}
        {qrSrc && (
          <img
            src={qrSrc}
            alt={`QR-kode til ${project.name}`}
            className="mx-auto h-56 w-56 rounded-full md:h-60 md:w-60"
          />
        )}
      </div>

      {/* Name line, with status and the menu. */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.6rem,2.2vw,2.25rem)] font-semibold leading-tight tracking-tight">{project.name}</h1>
          {project.client_name && <p className="text-sm text-muted-foreground">{project.client_name}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="flex items-center gap-2 text-sm font-medium">
            <span
              className={`h-2 w-2 rounded-full ${shareUrl ? "bg-primary" : "bg-muted-foreground/40"}`}
              aria-hidden="true"
            />
            {shareUrl ? "Live" : "Kladde"}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Flere valg">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="mr-2 h-3.5 w-3.5" />
                Rediger præsentation
              </DropdownMenuItem>
              {onDelete && (
                <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                  Slet præsentation
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <SheetCut label="Print i 100 %" />

      {/* Key values. */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <SheetPill label="Tilstand">{modeCopy.label}</SheetPill>
        <SheetPill label="Målestok">{scale}</SheetPill>
        {mode !== "multipoint" && (
          <SheetPill label="Rotation">{rotationLabel(project.initial_rotation, mode)}</SheetPill>
        )}
        {mode === "multipoint" && markerData && <SheetPill label="Markører">{markerData.length}</SheetPill>}
        <SheetPill label="Model">{fileName}</SheetPill>
        {project.location && <SheetPill label="Sted">{project.location}</SheetPill>}
      </div>

      {/* What the client does at the table. */}
      <ol className="flex flex-col gap-2 sm:flex-row" aria-label="Sådan ser kunden modellen">
        <SheetStep n={1}>Scan</SheetStep>
        <SheetStep n={2}>Tillad kamera</SheetStep>
        <SheetStep n={3}>Sigt på arket</SheetStep>
      </ol>

      {/* Spatial: one sheet per point. */}
      {mode === "multipoint" && markerData && markerData.length > 0 && (
        <>
          <SheetCut label={`Markører · ${markerData.length}`} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {markerData.map((marker) => {
              const color = getMarkerColor(marker.index);
              return (
                <div key={marker.index} className="space-y-2 rounded-2xl border border-foreground/10 bg-white/70 p-3.5 shadow-soft-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color.bg }} aria-hidden="true" />
                      <span className="label-narrow text-xs">Punkt</span>
                      <span className="text-lg font-semibold leading-none tabular-nums">{marker.index}</span>
                    </span>
                    {shareUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 px-2 text-xs"
                        onClick={() => downloadMarkerPDF(marker, project.name, shareUrl)}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        PDF
                      </Button>
                    )}
                  </div>
                  {marker.label && <p className="text-xs text-muted-foreground">{marker.label}</p>}
                  <dl className="grid grid-cols-3 gap-1 text-xs tabular-nums">
                    {(["x", "y", "z"] as const).map((axis) => (
                      <div key={axis} className="flex items-baseline gap-1">
                        <dt className="label-narrow text-[11px] text-muted-foreground">{axis}</dt>
                        <dd className="font-semibold">
                          {marker[axis] >= 0 ? "+" : "−"}
                          {Math.abs(marker[axis])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Actions: secondary downloads left, the one coloured action right. */}
      {shareUrl ? (
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1">
            {mode !== "multipoint" && project.share_link && (
              <>
                <Button variant="ghost" size="sm" className="gap-2" onClick={() => downloadSizedQrPng(project.share_link!, 100, project.name)}>
                  <Download className="h-3.5 w-3.5" />
                  QR 100 mm
                </Button>
                <Button variant="ghost" size="sm" className="gap-2" onClick={() => downloadSizedQrPng(project.share_link!, 50, project.name)}>
                  <Download className="h-3.5 w-3.5" />
                  QR 50 mm
                </Button>
              </>
            )}
            {mode === "multipoint" && (
              <>
                <Button variant="ghost" size="sm" className="gap-2" onClick={() => downloadQrPagePDF(project.name, shareUrl)}>
                  <FileText className="h-3.5 w-3.5" />
                  QR-side (PDF)
                </Button>
                <Button variant="ghost" size="sm" className="gap-2" onClick={() => downloadSpatialQrPng(shareUrl, "subtle", project.name)}>
                  <Download className="h-3.5 w-3.5" />
                  Enkel QR (PNG)
                </Button>
              </>
            )}
            <SharePopover shareUrl={shareUrl} projectName={project.name} />
          </div>
          {mode === "multipoint" ? (
            markerData && markerData.length > 0 && (
              <Button className="h-12 px-7 text-base" onClick={() => downloadAllMarkerPDFs(markerData, project.name, shareUrl)}>
                Print alle markørark
              </Button>
            )
          ) : (
            <Button className="h-12 px-7 text-base" onClick={printSheet}>
              Print QR-arket
            </Button>
          )}
        </footer>
      ) : (
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-sm text-muted-foreground">Præsentationen er ikke genereret endnu.</p>
          <Button className="h-12 px-7 text-base" onClick={onEdit}>
            Gør præsentationen klar
          </Button>
        </footer>
      )}
    </article>
    </div>
  );
};

export default ProjectOverview;
