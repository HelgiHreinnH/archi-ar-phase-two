import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjects } from "@/hooks/useProjects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Grid3X3, MapPin, LayoutPanelTop, Lock } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/usePlan";
import { FREE_MODEL_CAP, PLAN_COPY, canCreate, friendlyError } from "@/lib/plans";
import PageHeader from "@/components/PageHeader";
import Shape from "@/components/Shape";

type Mode = "tabletop" | "wall" | "multipoint";

const NewProject = () => {
  const navigate = useNavigate();
  const { createProject } = useProjects();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [mode, setMode] = useState<Mode>("tabletop");
  // Free vs paid (migration 009): Spatial (`multipoint`) is paid-only and free
  // accounts get FREE_MODEL_CAP Tabletop/Wall models. The DB trigger enforces
  // both; this only explains it up front.
  const { plan, quota } = usePlan();
  const spatialLocked = plan !== "paid";
  const allowed = canCreate(mode, plan, quota.used);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !allowed) return;

    setLoading(true);
    try {
      const project = await createProject.mutateAsync({
        name,
        mode,
        scale: "1:1",
      });
      toast({ title: "Præsentationen er oprettet" });
      navigate(`/dashboard/experiences/${project.id}`);
    } catch (error: unknown) {
      toast({ title: "Præsentationen kunne ikke oprettes", description: friendlyError(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-7 animate-fade-in">
      <div className="space-y-4">
        <Button variant="ghost" size="sm" className="-ml-3 gap-2" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          <span className="label-narrow text-xs">Tilbage</span>
        </Button>
        <PageHeader
          label="Præsentationer"
          title="Ny præsentation"
          text="Vælg, hvor modellen skal stå, og giv præsentationen et navn."
        />
      </div>

      {/* Mode Selection */}
      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setMode("tabletop")}
          className={`lift relative rounded-3xl border bg-card/85 p-5 text-left shadow-soft backdrop-blur-xl ${
            mode === "tabletop"
              ? "border-primary ring-2 ring-primary/25"
              : "border-foreground/[0.07] hover:border-primary/40"
          }`}
        >
          <div className="mb-3 flex items-center gap-3">
            <div className={`rounded-2xl p-2.5 transition-colors ${mode === "tabletop" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              <Grid3X3 className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">Bord</span>
          </div>
          <p className="text-sm text-foreground/75">
            QR-arket ligger fladt på bordet, og modellen står ovenpå i målestok.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setMode("wall")}
          className={`lift relative rounded-3xl border bg-card/85 p-5 text-left shadow-soft backdrop-blur-xl ${
            mode === "wall"
              ? "border-primary ring-2 ring-primary/25"
              : "border-foreground/[0.07] hover:border-primary/40"
          }`}
        >
          <div className="mb-3 flex items-center gap-3">
            <div className={`rounded-2xl p-2.5 transition-colors ${mode === "wall" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              <LayoutPanelTop className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">Væg</span>
          </div>
          <p className="text-sm text-foreground/75">
            QR-arket hænger på væggen, og modellen står lodret. Godt til kunst, paneler og vægmonteret inventar.
          </p>
        </button>


        <button
          type="button"
          onClick={() => setMode("multipoint")}
          aria-describedby={spatialLocked ? "spatial-paid-note" : undefined}
          className={`lift relative rounded-3xl border bg-card/85 p-5 text-left shadow-soft backdrop-blur-xl ${
            mode === "multipoint"
              ? spatialLocked
                ? "border-felles-yellow ring-2 ring-felles-yellow/40"
                : "border-primary ring-2 ring-primary/25"
              : "border-foreground/[0.07] hover:border-primary/40"
          }`}
        >
          {spatialLocked && (
            <span className="label-narrow absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-felles-yellow px-2.5 py-1 text-[11px] text-foreground">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Betalt
            </span>
          )}
          <div className="mb-3 flex items-center gap-3">
            <div className={`rounded-2xl p-2.5 transition-colors ${mode === "multipoint" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              <MapPin className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold">Spatial</span>
          </div>
          <p className="text-sm text-foreground/75">
            Tre markører i rummet. Modellen står i fuld størrelse, 1:1, hvor den skal bygges.
          </p>
        </button>
      </div>

      {mode === "multipoint" && spatialLocked && (
        <div
          id="spatial-paid-note"
          role="status"
          className="flex items-start gap-3 rounded-3xl border border-felles-yellow/70 bg-felles-yellow/15 p-5 text-sm text-foreground"
        >
          <Lock className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Spatial hører til den betalte plan</p>
            <p>{PLAN_COPY.spatialLocked}</p>
          </div>
        </div>
      )}

      {mode !== "multipoint" && plan === "free" && (
        <div
          role="status"
          className={`rounded-3xl border p-5 text-sm ${
            quota.reached
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-foreground/[0.07] bg-muted/50 text-foreground/75"
          }`}
        >
          {quota.reached ? (
            <>
              <p className="font-medium">Du har brugt dine gratis modeller</p>
              <p className="mt-1">{PLAN_COPY.capReached}</p>
            </>
          ) : (
            <p>
              {quota.used} af {FREE_MODEL_CAP} gratis modeller til bord og væg er brugt.
            </p>
          )}
        </div>
      )}

      <div className="relative">
      <Shape animate="mount" className="-right-6 -top-6 h-3/4 w-2/5 bg-felles-red lg:-right-10" from="-40px, 40px" />
      <Card className="relative">
        <CardHeader>
          <CardTitle>Navn</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Præsentationens navn *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Køkken, Strandvejen 14"
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" className="h-11" onClick={() => navigate(-1)}>
                Annuller
              </Button>
              <Button type="submit" className="h-11 px-6" disabled={loading || !name.trim() || !allowed}>
                {loading ? "Opretter…" : "Opret præsentation"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default NewProject;
