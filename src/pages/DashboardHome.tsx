import { useProjects } from "@/hooks/useProjects";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { FolderOpen, Plus, Clock, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { usePlan } from "@/hooks/usePlan";
import { PLAN_COPY } from "@/lib/plans";
import ProjectCardMenu from "@/components/ProjectCardMenu";
import { isArchived } from "@/lib/projectActions";
import { MODE_COPY, toExperienceMode } from "@/lib/modeCopy";
import { formatDate, statusLabel } from "@/lib/statusCopy";
import PageHeader from "@/components/PageHeader";
import Shape from "@/components/Shape";

const DashboardHome = () => {
  const { user } = useAuth();
  const { projects: allProjects, isLoading } = useProjects();
  // Archived experiences are tucked away on the Experiences page.
  const projects = allProjects.filter((p) => !isArchived(p));
  const allNames = allProjects.map((p) => p.name);
  const navigate = useNavigate();
  const { plan, quota, isLoading: planLoading } = usePlan();

  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "";

  const stats = [
    { label: "Præsentationer", value: projects.length, icon: FolderOpen, tile: "bg-primary text-primary-foreground" },
    { label: "Live", value: projects.filter((p) => p.status === "active").length, icon: Eye, tile: "bg-felles-yellow text-foreground" },
    { label: "Kladder", value: projects.filter((p) => p.status === "draft").length, icon: Clock, tile: "bg-felles-red text-white" },
  ];

  const newButton = (
    <Button className="h-12 px-7 text-base" onClick={() => navigate("/dashboard/experiences/new")}>
      <Plus className="mr-1 h-4 w-4" />
      Ny præsentation
    </Button>
  );

  return (
    <div className="mx-auto max-w-[1320px] space-y-10 animate-fade-in">
      <PageHeader
        label="Overblik"
        title={displayName ? `Hej ${displayName}` : "Hej"}
        text="Dine modeller, klar til næste kundemøde."
        action={newButton}
      />

      {/* Key numbers on glass cards, with the page's one colour shape behind them. */}
      <div className="relative">
        <Shape animate="mount" className="-right-6 -top-8 h-48 w-3/5 bg-primary md:-bottom-8 md:h-auto md:w-1/3 lg:-right-10" from="-40px, 40px" />
        <div className="relative grid gap-5 md:grid-cols-3">
          {stats.map((stat) => (
            <Card key={stat.label} className="flex items-center gap-4 p-5 lg:p-6">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${stat.tile}`}>
                <stat.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="label-narrow text-xs text-foreground/70">{stat.label}</p>
                <p className="text-4xl font-semibold leading-none tabular-nums">{isLoading ? "—" : stat.value}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Free-plan quota (migration 009) — paid accounts have no cap. */}
      {plan === "free" && !planLoading && (
        <div
          role="status"
          className={`relative flex flex-col gap-3 rounded-3xl border p-5 shadow-soft-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between lg:px-6 ${
            quota.reached ? "border-destructive/30 bg-destructive/5" : "border-foreground/[0.07] bg-card/85"
          }`}
        >
          <div>
            <p className="font-semibold">
              {quota.used} af {quota.cap} gratis modeller
              <span className="label-narrow ml-2 text-xs font-normal text-foreground/70">Bord og væg</span>
            </p>
            <p className={`mt-1 text-sm ${quota.reached ? "text-destructive" : "text-foreground/70"}`}>
              {quota.reached
                ? PLAN_COPY.capReached
                : "Spatial, hvor modellen står i fuld størrelse i rummet, hører til den betalte plan."}
            </p>
          </div>
          <div className="h-2.5 w-full shrink-0 overflow-hidden rounded-full bg-muted sm:w-48" aria-hidden="true">
            <div
              className={`h-full rounded-full ${quota.reached ? "bg-destructive" : "bg-primary"}`}
              style={{ width: `${Math.min(100, (quota.used / quota.cap) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Recent experiences */}
      <div className="relative">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Seneste præsentationer</h2>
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
        ) : projects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <FolderOpen className="h-6 w-6" />
              </span>
              <h3 className="mb-1 text-2xl font-semibold tracking-tight">Ingen præsentationer endnu</h3>
              <p className="mb-6 text-foreground/75">Upload en model, og hav den klar til dit næste møde.</p>
              {newButton}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 6).map((project) => {
              const config = MODE_COPY[toExperienceMode(project.mode)];
              const ModeIcon = config.icon;

              return (
                <Card
                  key={project.id}
                  className="lift cursor-pointer"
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
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge variant={project.status === "active" ? "default" : "outline"} className="text-xs">
                          {statusLabel(project.status)}
                        </Badge>
                        <ProjectCardMenu project={project} allNames={allNames} />
                      </div>
                    </div>
                    {project.client_name && (
                      <p className="text-sm text-muted-foreground">{project.client_name}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      Opdateret {formatDate(project.updated_at)}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardHome;
