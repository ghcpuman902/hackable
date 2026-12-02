import { markdownResponse, parsePatternGuideId, patternGuideMarkdown } from "@/lib/agent-guide";
import { PATTERN_LIST } from "@/lib/patterns";


export function generateStaticParams() {
  return PATTERN_LIST.map((p) => ({ id: p.id }));
}

export function GET(request: Request, ctx: { params: Promise<{ id: string }> } | { params: { id: string } }) {
  /* Next 16 may pass params as a promise. */
  return Promise.resolve(ctx.params).then((params) => {
    const id = parsePatternGuideId(params.id);
    const body = id ? patternGuideMarkdown(id) : null;
    if (!body) return markdownResponse(request, "Not found.\n", 404, "plain");
    return markdownResponse(request, body);
  });
}
