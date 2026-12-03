import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  MoreHorizontal, ExternalLink, Share2, Link2, FileText, Pencil, Copy, Archive, ArchiveRestore, Trash2, Loader2, ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import SharePopover from "@/components/SharePopover";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { friendlyError } from "@/lib/plans";
import { buildPublicExperienceUrl } from "@/lib/publicExperienceUrl";
import { downloadTabletopPrintSheet } from "@/lib/generateTabletopPDF";
import { ARCHIVED, deleteProject, duplicateProject, isArchived, restoredStatus } from "@/lib/projectActions";
import type { Tables } from "@/integrations/supabase/types";

type Project = Tables<"projects">;

interface ProjectCardMenuProps {
  project: Project;
  /** All of the user's project names — used to name duplicates. */
  allNames: ReadonlyArray<string>;
}

type OpenDialog = null | "share" | "rename" | "details" | "archive" | "delete";

const detailsOf = (p: Project) => ({
  client_name: p.client_name || "",
  location: p.location || "",
  description: p.description || "",
});

/**
 * The ⋯ menu in the top-right corner of an experience card (Dashboard and
 * Experiences list). Clicks inside never open the card itself.
 */
const ProjectCardMenu = ({ project, allNames }: ProjectCardMenuProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState(project.name);
  // Client / location / description — moved here from the upload wizard
  // (Oct 2026 UI review): optional project info, added whenever it suits.
  const [details, setDetails] = useState(() => detailsOf(project));

  const archived = isArchived(project);
  const live = project.status === "active" && !!project.share_link;
  const shareUrl = project.share_link ? buildPublicExperienceUrl(project.share_link) : null;
  const singleQr = project.mode === "tabletop" || project.mode === "wall";

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["projects"] });
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      console.error(`[ProjectCardMenu] ${label} failed:`, err);
      toast({ title: `${label} lykkedes ikke`, description: friendlyError(err), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const copyLink = () => run("Kopiering af link", async () => {
    await navigator.clipboard.writeText(shareUrl!);
    toast({ title: "Kundens link er kopieret" });
  });

  const printSheet = () => run("Print af arket", async () => {
    let storedQrUrl: string | null = null;
    if (project.qr_code_url) {
      const { data } = await supabase.storage.from("project-assets").createSignedUrl(project.qr_code_url, 300);
      storedQrUrl = data?.signedUrl ?? null;
    }
    await downloadTabletopPrintSheet(project.name, shareUrl!, project.mode === "wall" ? "wall" : "table", storedQrUrl);
  });

  const rename = () => run("Omdøbning", async () => {
    const name = newName.trim();
    if (!name || name === project.name) { setDialog(null); return; }
    const { error } = await supabase.from("projects").update({ name }).eq("id", project.id);
    if (error) throw error;
    await refresh();
    setDialog(null);
    toast({ title: "Navnet er ændret", description: name });
  });

  const saveDetails = () => run("Lagring af detaljer", async () => {
    const { error } = await supabase
      .from("projects")
      .update({
        client_name: details.client_name.trim() || null,
        location: details.location.trim() || null,
        description: details.description.trim() || null,
      })
      .eq("id", project.id);
    if (error) throw error;
    await refresh();
    setDialog(null);
    toast({ title: "Detaljerne er gemt" });
  });

  const duplicate = () => run("Kopiering", async () => {
    const copy = await duplicateProject(project, allNames);
    await refresh();
    toast({
      title: "Kopi lavet",
      description: copy.model_url || !project.model_url
        ? `"${copy.name}" er en ny kladde.`
        : `"${copy.name}" er en ny kladde. Modellen kunne ikke kopieres, så upload den igen.`,
    });
  });

  const setArchived = (toArchive: boolean) => run(toArchive ? "Arkivering" : "Gendannelse", async () => {
    const status = toArchive ? ARCHIVED : restoredStatus(project);
    const { error } = await supabase.from("projects").update({ status }).eq("id", project.id);
    if (error) throw error;
    await refresh();
    setDialog(null);
    toast({
      title: toArchive ? "Arkiveret" : "Gendannet",
      description: toArchive
        ? "Kundens link er slået fra. Du kan gendanne den når som helst under Arkiverede."
        : status === "active" ? "Kundens link virker igen." : "Tilbage blandt dine præsentationer som kladde.",
    });
  });

  const remove = () => run("Sletning", async () => {
    await deleteProject(project.id);
    await refresh();
    setDialog(null);
    toast({ title: "Præsentationen er slettet" });
  });

  return (
    <div onClick={stop} onKeyDown={stop}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 -mr-2 -mt-1 text-muted-foreground hover:text-foreground"
            aria-label={`Valg for ${project.name}`}
            disabled={busy}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56" onClick={stop}>
          <DropdownMenuItem onSelect={() => navigate(`/dashboard/experiences/${project.id}`)}>
            <ExternalLink className="mr-2 h-4 w-4" /> Åbn
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!live} onSelect={() => setDialog("share")}>
            <Share2 className="mr-2 h-4 w-4" /> Del…
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!live} onSelect={copyLink}>
            <Link2 className="mr-2 h-4 w-4" /> Kopiér kundens link
          </DropdownMenuItem>
          {singleQr && (
            <DropdownMenuItem disabled={!live} onSelect={printSheet}>
              <FileText className="mr-2 h-4 w-4" /> Hent QR-arket til print
            </DropdownMenuItem>
          )}
          {!live && !archived && (
            <p className="px-2 pb-1.5 text-[11px] text-muted-foreground">Gør præsentationen klar for at dele den.</p>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => { setNewName(project.name); setDialog("rename"); }}>
            <Pencil className="mr-2 h-4 w-4" /> Omdøb…
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { setDetails(detailsOf(project)); setDialog("details"); }}>
            <ClipboardList className="mr-2 h-4 w-4" /> Detaljer…
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={duplicate}>
            <Copy className="mr-2 h-4 w-4" /> Lav en kopi
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {archived ? (
            <DropdownMenuItem onSelect={() => setArchived(false)}>
              <ArchiveRestore className="mr-2 h-4 w-4" /> Gendan
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setDialog("archive")}>
              <Archive className="mr-2 h-4 w-4" /> Arkivér…
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDialog("delete")}>
            <Trash2 className="mr-2 h-4 w-4" /> Slet…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {shareUrl && (
        <SharePopover
          shareUrl={shareUrl}
          projectName={project.name}
          open={dialog === "share"}
          onOpenChange={(o) => setDialog(o ? "share" : null)}
        />
      )}

      <Dialog open={dialog === "rename"} onOpenChange={(o) => setDialog(o ? "rename" : null)}>
        <DialogContent className="sm:max-w-sm" onClick={stop}>
          <DialogHeader>
            <DialogTitle>Omdøb præsentationen</DialogTitle>
            <DialogDescription>Kunden ser dette navn, når modellen vises.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-2"
            onSubmit={(e) => { e.preventDefault(); void rename(); }}
          >
            <Label htmlFor={`rename-${project.id}`}>Navn</Label>
            <Input id={`rename-${project.id}`} value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus maxLength={120} />
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>Annuller</Button>
              <Button type="submit" disabled={busy || !newName.trim()}>Gem</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "details"} onOpenChange={(o) => setDialog(o ? "details" : null)}>
        <DialogContent className="sm:max-w-md" onClick={stop}>
          <DialogHeader>
            <DialogTitle>Detaljer</DialogTitle>
            <DialogDescription>Valgfrit. Vises på kortet, så du lettere finder præsentationen igen.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); void saveDetails(); }}
          >
            <div className="space-y-2">
              <Label htmlFor={`client-${project.id}`}>Kunde</Label>
              <Input
                id={`client-${project.id}`}
                value={details.client_name}
                onChange={(e) => setDetails((d) => ({ ...d, client_name: e.target.value }))}
                placeholder="Familien Lindgren"
                autoFocus
                maxLength={120}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`location-${project.id}`}>Sted</Label>
              <Input
                id={`location-${project.id}`}
                value={details.location}
                onChange={(e) => setDetails((d) => ({ ...d, location: e.target.value }))}
                placeholder="Strandvejen 14, København"
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`description-${project.id}`}>Beskrivelse</Label>
              <Textarea
                id={`description-${project.id}`}
                value={details.description}
                onChange={(e) => setDetails((d) => ({ ...d, description: e.target.value }))}
                placeholder="Ny indretning af stue og spisestue…"
                rows={3}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>Annuller</Button>
              <Button type="submit" disabled={busy}>Gem</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "archive"} onOpenChange={(o) => setDialog(o ? "archive" : null)}>
        <AlertDialogContent onClick={stop}>
          <AlertDialogHeader>
            <AlertDialogTitle>Arkivér "{project.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Den flyttes til Arkiverede, og kundens link virker ikke, før du gendanner den.
              {singleQr && " Den tæller stadig med i dine gratis modeller til bord og væg."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuller</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void setArchived(true); }} disabled={busy}>
              Arkivér
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={dialog === "delete"} onOpenChange={(o) => setDialog(o ? "delete" : null)}>
        <AlertDialogContent onClick={stop}>
          <AlertDialogHeader>
            <AlertDialogTitle>Slet "{project.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Præsentationen og kundens link slettes for altid. Det kan ikke fortrydes.
              {!archived && " Vil du beholde den, men gemme den væk, så arkivér den i stedet."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuller</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); void remove(); }}
              disabled={busy}
            >
              Slet
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProjectCardMenu;
