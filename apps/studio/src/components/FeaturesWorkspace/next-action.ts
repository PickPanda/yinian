import type { StageName } from "@workflow/protocol"

export function getNextActionLabel(nextStage: StageName | null) {
  if (!nextStage) return "No next action"
  if (nextStage === "review") return "Review build result and verify output"
  if (nextStage === "build") return "Implement changes and run build"
  if (nextStage === "tester") return "Run tests and validate behavior"
  if (nextStage === "debug") return "Debug failures and patch issues"
  if (nextStage === "strategy") return "Define strategy and approach"
  if (nextStage === "plan") return "Create plan and tasks"
  if (nextStage === "spec") return "Write specification and constraints"
  if (nextStage === "intake") return "Clarify requirements and scope"
  if (nextStage === "changelog") return "Draft changelog for current iteration"
  if (nextStage === "change-report") return "Generate change report and impacts"
  return `Run ${nextStage}`
}

