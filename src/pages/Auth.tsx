import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { ArrowRight } from "lucide-react";
import LogoTile from "@/components/LogoTile";
import Shape from "@/components/Shape";
import imgRoom from "@/assets/landing/jakub-zerdzicki-Sj2Z2WVhhfc.jpg";

/**
 * Login and sign-up. Same pattern as the front page (3 Dec 2026): white ground,
 * text and form on one side, a photo with one soft colour shape on the other.
 */
const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/dashboard");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        toast({
          title: "Tjek din e-mail",
          description: "Vi har sendt dig et link, så du kan bekræfte din konto.",
        });
      }
    } catch (error: unknown) {
      toast({
        title: "Det gik ikke",
        description: error instanceof Error ? error.message : String(error),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-hidden bg-card text-foreground">
      <div className="mx-auto grid min-h-screen w-full max-w-[1320px] items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12">
        {/* Brand side */}
        <div className="hidden space-y-8 lg:col-span-7 lg:block">
          <Link to="/" className="inline-flex items-center gap-3">
            <LogoTile size={44} />
            <span className="leading-tight">
              <span className="block text-2xl font-semibold">Felles AR</span>
              <span className="label-narrow block text-xs text-foreground/70">
                Archi AR · til arkitekter og indretningsarkitekter
              </span>
            </span>
          </Link>
          <p className="max-w-xl text-[clamp(2rem,3.1vw,3.2rem)] font-semibold leading-[1.06] tracking-tight">
            Du ser rummet i tegningen. Nu kan din kunde også.
          </p>
          <div className="relative max-w-2xl animate-fade-in">
            <Shape animate="mount" className="-bottom-8 -right-8 h-3/4 w-3/4 bg-primary" from="-40px, -40px" />
            <img
              src={imgRoom}
              alt="En hånd holder en telefon op foran et rum, og skærmen viser rummet"
              className="relative h-[min(42svh,400px)] w-full rounded-3xl object-cover shadow-soft"
            />
          </div>
        </div>

        {/* Form side */}
        <div className="lg:col-span-5">
          <div className="mx-auto w-full max-w-md space-y-7 rounded-3xl border border-foreground/[0.07] bg-card/85 p-7 shadow-soft backdrop-blur-xl sm:p-9">
            <div className="space-y-2">
              <Link to="/" className="mb-6 flex items-center gap-2 lg:hidden">
                <LogoTile size={28} />
                <span className="text-xl font-semibold">Felles AR</span>
              </Link>
              <p className="label-narrow text-sm text-foreground/70">{isLogin ? "Log ind" : "Ny konto"}</p>
              <h1 className="text-3xl font-semibold tracking-tight">
                {isLogin ? "Velkommen tilbage" : "Opret din konto"}
              </h1>
              <p className="text-foreground/75">
                {isLogin
                  ? "Log ind for at se dine præsentationer."
                  : "Tre modeller i målestok er gratis. Intet betalingskort."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Fulde navn</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dit navn"
                    required
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dig@tegnestue.dk"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Adgangskode</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>

              <Button type="submit" className="h-12 w-full text-base" disabled={loading}>
                {loading ? "Indlæser…" : isLogin ? "Log ind" : "Opret konto"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            <div className="text-center text-sm text-muted-foreground">
              {isLogin ? "Har du ikke en konto?" : "Har du allerede en konto?"}{" "}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="font-semibold text-primary hover:underline"
              >
                {isLogin ? "Opret konto" : "Log ind"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
