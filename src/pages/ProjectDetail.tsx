import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { deleteProject } from "@/lib/projectActions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { Tables } from "@/integrations/supabase/types";
import ExperienceWizard from "@/components/ExperienceWizard";
import ProjectOverview from "@/components/ProjectOverview";
import { MODE_COPY, toExperienceMode } from "@/lib/modeCopy";
import { statusLabel } from "@/lib/statusCopy";

type Project = Tables<"projects">;


const ProjectDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data as Project;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-48 animate-pulse rounded-full bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Præsentationen blev ikke fundet.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/dashboard/experiences")}>
          Tilbage til præsentationer
        </Button>
      </div>
    );
  }

  const mode = toExperienceMode(project.mode);
  const config = MODE_COPY[mode];
  const ModeIcon = config.icon;
  const isActive = project.status === "active";
  const showOverview = isActive && !editing;

  const handleProjectUpdate = () => {
    queryClient.invalidateQueries({ queryKey: ["project", id] });
  };

  const handleDelete = async () => {
    if (!confirm("Vil du slette denne præsentation? Det kan ikke fortrydes.")) return;
    try {
      await deleteProject(id!);
      toast({ title: "Præsentationen er slettet" });
      navigate("/dashboard/experiences");
    } catch {
      toast({ title: "Præsentationen kunne ikke slettes", variant: "destructive" });
    }
  };

  return (
    <div className={`${showOverview ? "max-w-5xl" : "max-w-6xl"} mx-auto space-y-4 animate-fade-in`}>
      {/* Header: on the overview the sheet carries the name, so only the way back is shown. */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" className="gap-2 px-2" onClick={() => navigate("/dashboard/experiences")}>
          <ArrowLeft className="h-4 w-4" />
          <span className="label-narrow text-xs">Præsentationer</span>
        </Button>
        {!showOverview && (
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{project.name}</h1>
            <Badge variant="secondary" className="gap-1 text-xs">
              <ModeIcon className="h-3 w-3" />
              {config.label}
            </Badge>
            <Badge variant="outline" className="text-xs">{statusLabel(project.status)}</Badge>
          </div>
        )}
      </div>

      {/* Content: Overview or Wizard */}
      {showOverview ? (
        <ProjectOverview
          project={project}
          onEdit={() => setEditing(true)}
          onDelete={handleDelete}
        />
      ) : (
        <ExperienceWizard
          project={project}
          onProjectUpdate={() => {
            handleProjectUpdate();
            // If the project just became active, switch to overview
            if (editing) setEditing(false);
          }}
        />
      )}
    </div>
  );
};

export default ProjectDetail;
