import { llmsTxt, markdownResponse } from "@/lib/agent-guide";


/* Short index in the llms.txt style: points at /agent.md and every scam page. Served as plain text. */
export function GET(request: Request) {
  return markdownResponse(request, llmsTxt(), 200, "plain");
}
