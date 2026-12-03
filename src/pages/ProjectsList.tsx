import { useProjects } from "@/hooks/useProjects";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Plus, FolderOpen, FileBox, FileQuestion, Archive, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import ProjectCardMenu from "@/components/ProjectCardMenu";
import { isArchived } from "@/lib/projectActions";
import { MODE_COPY, toExperienceMode } from "@/lib/modeCopy";
import { formatDate, statusLabel } from "@/lib/statusCopy";
import PageHeader from "@/components/PageHeader";
import Shape from "@/components/Shape";

const ProjectsList = () => {
  const { projects: allProjects, isLoading } = useProjects();
  const navigate = useNavigate();
  const [view, setView] = useState<"current" | "archived">("current");
  const archivedCount = allProjects.filter(isArchived).length;
  const projects = allProjects.filter((p) => (view === "archived" ? isArchived(p) : !isArchived(p)));
  const allNames = allProjects.map((p) => p.name);

  const newButton = (
    <Button className="h-12 px-7 text-base" onClick={() => navigate("/dashboard/experiences/new")}>
      <Plus className="mr-1 h-4 w-4" />
      Ny præsentation
    </Button>
  );

  return (
    <div className="mx-auto max-w-[1320px] space-y-8 animate-fade-in">
      <PageHeader
        label="Præsentationer"
        value={isLoading ? undefined : projects.length}
        title="Dine modeller, klar til næste kundemøde."
        action={newButton}
      />

      {(archivedCount > 0 || view === "archived") && (
        <div role="tablist" aria-label="Filtrer præsentationer" className="inline-flex rounded-full border border-foreground/10 bg-card/75 p-1 text-sm shadow-soft-sm backdrop-blur-xl">
          {([["current", "Aktuelle"], ["archived", `Arkiverede (${archivedCount})`]] as const).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={view === key}
              onClick={() => setView(key)}
              className={`rounded-full px-4 py-1.5 transition-colors ${
                view === key ? "bg-primary font-semibold text-primary-foreground" : "text-foreground/70 hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-muted rounded w-2/3 mb-3" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : view === "archived" && projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Archive className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-foreground/75">Intet er arkiveret.</p>
          </CardContent>
        </Card>
      ) : projects.length === 0 ? (
        <div className="relative">
          <Shape animate="mount" className="-right-6 -top-8 h-3/5 w-2/5 bg-felles-yellow lg:-right-10" from="-40px, 40px" />
          <Card className="relative">
            <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <FolderOpen className="h-6 w-6" />
              </span>
              <h3 className="mb-2 text-2xl font-semibold tracking-tight">Ingen præsentationer endnu</h3>
              <p className="mb-6 max-w-sm text-foreground/75">Upload en model, og hav den klar til dit næste møde.</p>
              {newButton}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="relative">
          <Shape animate="mount" className="-right-6 -top-8 h-40 w-3/5 bg-felles-yellow md:h-56 md:w-1/3 lg:-right-10" from="-40px, 40px" />
          <div className="relative grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const config = MODE_COPY[toExperienceMode(project.mode)];
            const ModeIcon = config.icon;

            return (
              <Card
                key={project.id}
                className={`lift group cursor-pointer ${isArchived(project) ? "opacity-70" : ""}`}
                onClick={() => navigate(`/dashboard/experiences/${project.id}`)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <span className="label-narrow mb-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <ModeIcon className="h-3 w-3" />
                        {config.label}
                      </span>
                      <h3 className="truncate text-lg font-semibold">{project.name}</h3>
                      {project.client_name && (
                        <p className="text-sm text-muted-foreground truncate">{project.client_name}</p>
                      )}
                    </div>
                    <ProjectCardMenu project={project} allNames={allNames} />
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <Badge variant={project.status === "active" ? "default" : "outline"} className="text-xs">
                      {statusLabel(project.status)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(project.updated_at)}</span>
                  </div>

                  <div className="flex items-center gap-2 mt-3">
                    {project.model_url ? (
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <FileBox className="h-3 w-3" />
                        Model klar
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] gap-1 text-muted-foreground">
                        <FileQuestion className="h-3 w-3" />
                        Ingen model
                      </Badge>
                    )}
                    {project.location && (
                      <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{project.location}</span>
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsList;
