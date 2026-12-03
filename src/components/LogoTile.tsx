import { Box } from "lucide-react";

interface LogoTileProps {
  /** Side length in px. */
  size?: number;
  className?: string;
}

/**
 * The Felles AR logo: a square tile with sharp corners in the tool's accent colour
 * and the white cube (Felles design system v0.4, 1 Dec 2026). The tile inside the
 * printed QR badge is a separate, locked design and is not drawn from here.
 */
const LogoTile = ({ size = 32, className = "" }: LogoTileProps) => (
  <span
    aria-hidden="true"
    className={`inline-flex shrink-0 items-center justify-center bg-primary text-primary-foreground ${className}`}
    style={{ width: size, height: size }}
  >
    <Box style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2} />
  </span>
);

export default LogoTile;
