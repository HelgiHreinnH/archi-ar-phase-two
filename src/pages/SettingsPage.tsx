import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Download, Trash2, Shield, Package, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import Shape from "@/components/Shape";
import { accountSummary, confirmPhrase, downloadModelsZip, phraseMatches } from "@/lib/accountDeletion";

const SettingsPage = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Delete account: 1 what goes, 2 download or continue, 3 type the phrase (Helgi, 17 Nov 2026).
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof accountSummary>> | null>(null);
  const [typed, setTyped] = useState("");
  const [zipping, setZipping] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const phrase = confirmPhrase(user?.email);

  const openDelete = async (open: boolean) => {
    setDeleteOpen(open);
    if (!open) return;
    setStep(1);
    setTyped("");
    setDownloaded(false);
    setSummary(null);
    try {
      setSummary(await accountSummary());
    } catch {
      setSummary({ projects: [], models: 0 });
    }
  };

  const handleDownloadModels = async (projects = summary?.projects) => {
    try {
      const list = projects ?? (await accountSummary()).projects;
      setZipping("Forbereder…");
      const n = await downloadModelsZip(list, (done, total) =>
        setZipping(done < total ? `Pakker ${done + 1} af ${total}…` : "Gemmer…"),
      );
      setDownloaded(n > 0);
      toast(n
        ? { title: "Modellerne er hentet", description: `${n} ${n === 1 ? "model" : "modeller"} gemt som .zip-fil.` }
        : { title: "Ingen modeller at hente", description: "Ingen af dine præsentationer har en model endnu." });
    } catch {
      toast({ title: "Modellerne kunne ikke hentes", description: "De kunne ikke pakkes. Prøv igen.", variant: "destructive" });
    } finally {
      setZipping(null);
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const res = await supabase.functions.invoke("export-user-data", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (res.error) throw res.error;

      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `user-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({ title: "Dine data er hentet" });
    } catch {
      toast({ title: "Dine data kunne ikke hentes", description: "Prøv igen.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const res = await supabase.functions.invoke("delete-user-data", {
        body: { confirmPhrase: typed },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (res.error) throw res.error;

      await signOut();
      navigate("/");
      toast({ title: "Kontoen er slettet", description: "Din konto og alle data er fjernet for altid." });
    } catch {
      toast({ title: "Kontoen kunne ikke slettes", description: "Prøv igen.", variant: "destructive" });
    } finally {
      setDeleting(false);
      setTyped("");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-7 animate-fade-in">
      <PageHeader label="Indstillinger" title="Din konto og dine data." />

      <div className="relative">
      <Shape animate="mount" className="-right-6 -top-8 h-56 w-2/5 bg-felles-yellow lg:-right-10" from="-40px, 40px" />
      <Card className="relative">
        <CardHeader>
          <CardTitle>Profil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>E-mail</Label>
            <Input value={user?.email || ""} disabled />
          </div>
          <div className="space-y-2">
            <Label>Fulde navn</Label>
            <Input value={user?.user_metadata?.full_name || ""} placeholder="Dit navn" disabled />
          </div>
          <div className="space-y-2">
            <Label>Tegnestue</Label>
            <Input placeholder="Din tegnestue eller dit firma" disabled />
          </div>
          <Button disabled>Gem ændringer</Button>
        </CardContent>
      </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" /> Data og privatliv
          </CardTitle>
          <CardDescription>
            Du kan hente eller slette dine personlige data, som GDPR giver dig ret til.{" "}
            <a href="/privacy" className="text-primary underline">Læs privatlivspolitikken</a>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white/70 p-4">
            <div>
              <p className="font-medium">Hent dine data</p>
              <p className="text-sm text-muted-foreground">Alle dine personlige data som én JSON-fil.</p>
            </div>
            <Button variant="outline" onClick={handleExportData} disabled={exporting}>
              <Download className="mr-2 h-4 w-4" />
              {exporting ? "Henter…" : "Hent"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-white/70 p-4">
            <div>
              <p className="font-medium">Hent dine modeller</p>
              <p className="text-sm text-muted-foreground">3D-modellen (GLB) fra hver præsentation i én .zip-fil.</p>
            </div>
            <Button variant="outline" onClick={() => handleDownloadModels()} disabled={!!zipping}>
              {zipping ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Package className="mr-2 h-4 w-4" />}
              {zipping ?? "Hent .zip"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-white/70 p-4">
            <div>
              <p className="font-medium text-destructive">Slet konto</p>
              <p className="text-sm text-muted-foreground">Sletter din konto, dine præsentationer og alle uploadede filer for altid.</p>
            </div>
            <AlertDialog open={deleteOpen} onOpenChange={(o) => { if (!deleting) void openDelete(o); }}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Slet
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <p className="text-xs font-medium text-muted-foreground">Trin {step} af 3</p>

                {step === 1 && (
                  <>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Vil du slette din konto?</AlertDialogTitle>
                      <AlertDialogDescription asChild>
                        <div className="space-y-2">
                          <p>Alt herunder slettes for altid. Det kan ikke fortrydes.</p>
                          <ul className="list-disc pl-5">
                            <li>
                              {summary
                                ? `${summary.projects.length} ${summary.projects.length === 1 ? "præsentation" : "præsentationer"} og ${summary.models} ${summary.models === 1 ? "3D-model" : "3D-modeller"}`
                                : "Dine præsentationer og 3D-modeller"}
                            </li>
                            <li>QR-koder, markørark og kundernes links (de holder op med at virke)</li>
                            <li>Din profil og dit login</li>
                          </ul>
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuller</AlertDialogCancel>
                      <Button variant="destructive" onClick={() => setStep(2)}>Fortsæt</Button>
                    </AlertDialogFooter>
                  </>
                )}

                {step === 2 && (
                  <>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Vil du gemme dine modeller?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Hent dine 3D-modeller som én .zip-fil, før de slettes. Du får hver præsentations
                        GLB, som den ligger hos Felles AR (gjort let til telefonen, hvis du valgte det).
                        QR-koder og markørark er ikke med.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <Button
                      variant="outline"
                      onClick={() => handleDownloadModels()}
                      disabled={!!zipping || !summary?.models}
                    >
                      {zipping ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Package className="mr-2 h-4 w-4" />}
                      {zipping ?? (summary?.models ? `Hent ${summary.models} ${summary.models === 1 ? "model" : "modeller"} (.zip)` : "Ingen modeller at hente")}
                    </Button>
                    {downloaded && <p className="text-sm text-muted-foreground">Hentet. Tjek din mappe med overførsler, før du går videre.</p>}
                    <AlertDialogFooter>
                      <Button variant="ghost" onClick={() => setStep(1)} disabled={!!zipping}>Tilbage</Button>
                      <Button variant="destructive" onClick={() => setStep(3)} disabled={!!zipping}>
                        {downloaded ? "Fortsæt til sletning" : "Spring over og slet"}
                      </Button>
                    </AlertDialogFooter>
                  </>
                )}

                {step === 3 && (
                  <>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Bekræft sletning</AlertDialogTitle>
                      <AlertDialogDescription>
                        Skriv <span className="font-mono font-semibold text-foreground">{phrase}</span> for at slette din konto.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-2 py-2">
                      <Label htmlFor="delete-phrase">Bekræftelse</Label>
                      <Input
                        id="delete-phrase"
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        className="font-mono"
                        placeholder={phrase}
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                      />
                    </div>
                    <AlertDialogFooter>
                      <Button variant="ghost" onClick={() => setStep(2)} disabled={deleting}>Tilbage</Button>
                      <Button
                        variant="destructive"
                        onClick={handleDeleteAccount}
                        disabled={!phraseMatches(typed, user?.email) || deleting}
                      >
                        {deleting ? "Sletter…" : "Slet min konto"}
                      </Button>
                    </AlertDialogFooter>
                  </>
                )}
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPage;
