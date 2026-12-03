import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Share2, Copy, Download, Mail, Link2, QrCode, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import QRCode from "qrcode";

interface SharePopoverProps {
  shareUrl: string;
  projectName: string;
  /** Controlled mode (e.g. opened from a card's ⋯ menu): no trigger button is rendered. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SharePopover = ({ shareUrl, projectName, open, onOpenChange }: SharePopoverProps) => {
  const controlled = open !== undefined;
  const [tab, setTab] = useState("share");
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  // Reset QR when shareUrl changes (different project)
  useEffect(() => {
    setQrDataUrl(null);
  }, [shareUrl]);

  // Generate QR from the project-specific shareUrl
  useEffect(() => {
    if (tab === "qr" && !qrDataUrl) {
      QRCode.toDataURL(shareUrl, {
        width: 400,
        margin: 2,
        color: { dark: "#212121", light: "#FFFFFF" },
        type: "image/png" as const,
      }).then(setQrDataUrl).catch(() => {});
    }
  }, [tab, shareUrl, qrDataUrl]);

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast({ title: "Linket er kopieret" });
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `qr_${projectName.replace(/\s+/g, "_")}.png`;
    a.click();
  };

  const sendEmail = () => {
    if (!email) {
      toast({ title: "Skriv en e-mailadresse", variant: "destructive" });
      return;
    }
    const subject = encodeURIComponent(`${projectName}: se forslaget på dit eget bord`);
    const body = encodeURIComponent(
      `${message ? message + "\n\n" : ""}Åbn linket på din telefon for at se modellen:\n${shareUrl}`
    );
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_self");
    toast({ title: "Åbner dit mailprogram…" });
  };

  return (
    <Dialog {...(controlled ? { open, onOpenChange } : {})}>
      {!controlled && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2">
            <Share2 className="h-3.5 w-3.5" />
            Del
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogTitle className="text-base font-semibold">Del præsentationen</DialogTitle>
        <div className="space-y-4">
          <ToggleGroup
            type="single"
            value={tab}
            onValueChange={(v) => v && setTab(v)}
            className="w-full"
          >
            <ToggleGroupItem value="share" className="flex-1 gap-1.5 text-xs">
              <Link2 className="h-3.5 w-3.5" />
              Link
            </ToggleGroupItem>
            <ToggleGroupItem value="qr" className="flex-1 gap-1.5 text-xs">
              <QrCode className="h-3.5 w-3.5" />
              QR-kode
            </ToggleGroupItem>
          </ToggleGroup>

          {tab === "share" && (
            <div className="space-y-3">
              {/* Copy link */}
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={shareUrl}
                  className="h-8 text-xs font-mono flex-1"
                />
                <Button size="icon" variant="outline" className="h-8 w-8 shrink-0" onClick={copyLink}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>

              {/* Email form */}
              <div className="border-t pt-3 space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Eller send med e-mail</p>
                <div>
                  <Label className="text-xs">Modtagerens e-mail</Label>
                  <Input
                    type="email"
                    placeholder="kunde@eksempel.dk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Besked (valgfri)</Label>
                  <Input
                    placeholder="Her er forslaget, vi talte om…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <Button size="sm" className="w-full gap-2" onClick={sendEmail}>
                  <Mail className="h-3.5 w-3.5" />
                  Send med e-mail
                </Button>
              </div>
            </div>
          )}

          {tab === "qr" && (
            <div className="space-y-3 flex flex-col items-center">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR-kode" className="w-48 h-48 rounded-md border" />
              ) : (
                <div className="w-48 h-48 rounded-md border bg-muted animate-pulse" />
              )}
              <Button size="sm" variant="outline" className="gap-2" onClick={downloadQR}>
                <Download className="h-3.5 w-3.5" />
                Hent QR-koden
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SharePopover;
