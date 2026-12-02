import { agentGuideMarkdown, markdownResponse } from "@/lib/agent-guide";


export function GET(request: Request) {
  return markdownResponse(request, agentGuideMarkdown());
}
