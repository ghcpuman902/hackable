import Link from "next/link";
import { SOURCES } from "@/lib/synthetic";
import { SourceRoll } from "./Searching";

/* Sources we check: flat, third level. One line pushes through every source (logo, name and what we check there),
   paused while hovered or focused, and "All 8" beside it goes to How it works, where every source is listed. */
export function SourceRow() {
  return (
    <span className="srow">
      <span className="src-roll" aria-hidden="true"><span className="src-clip"><SourceRoll what step={2.4} /></span></span>
      <Link className="src-all" href="/how-it-works#sources-heading" aria-label={`All ${SOURCES.length} sources we check, on How it works`}>
        All {SOURCES.length}
      </Link>
    </span>
  );
}
