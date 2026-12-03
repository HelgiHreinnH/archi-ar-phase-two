import { useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/hooks/useAuth";
import { LayoutDashboard, FolderOpen, Settings, LogOut, HelpCircle } from "lucide-react";
import LogoTile from "@/components/LogoTile";
import { Button } from "@/components/ui/button";

const navItems = [
  { title: "Overblik", url: "/dashboard", icon: LayoutDashboard },
  { title: "Præsentationer", url: "/dashboard/experiences", icon: FolderOpen },
  { title: "Sådan virker det", url: "/dashboard/how-it-works", icon: HelpCircle },
  { title: "Indstillinger", url: "/dashboard/settings", icon: Settings },
];

export function AppSidebar() {
  const { signOut, user } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <Sidebar collapsible="icon">
      <div className="flex items-center gap-2.5 p-4">
        <LogoTile size={28} />
        {!collapsed && (
          <span className="leading-tight">
            <span className="block font-display text-lg font-semibold text-sidebar-foreground">Felles AR</span>
            <span className="label-narrow block text-[11px] text-sidebar-foreground/60">Archi AR</span>
          </span>
        )}
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="label-narrow">Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1.5">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild className="h-10 rounded-full px-3.5">
                    <NavLink
                      to={item.url}
                      end={item.url === "/dashboard"}
                      className="hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-semibold"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="p-2">
          {!collapsed && user && (
            <p className="text-xs text-sidebar-foreground/60 truncate mb-2 px-2">
              {user.email}
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span className="ml-2">Log ud</span>}
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
