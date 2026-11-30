import * as React from "react";
import { api, type RoundtableSkillSpec } from "@/services/client";

export function useStartRoundtableState(workflowRoot: string) {
  const [roundtableSkills, setRoundtableSkills] = React.useState<
    RoundtableSkillSpec[]
  >([]);
  const [selectedRoundtableSkillIds, setSelectedRoundtableSkillIds] =
    React.useState<string[]>([]);

  const selectedRoundtableSkills = React.useMemo(
    () =>
      roundtableSkills.filter((skill) =>
        selectedRoundtableSkillIds.includes(skill.id),
      ),
    [roundtableSkills, selectedRoundtableSkillIds],
  );

  const reloadRoundtableSkills = React.useCallback(async () => {
    const result = await api.roundtableSkills({
      workflowRoot,
    });
    const skills = result.skills ?? [];

    setRoundtableSkills(skills);
    setSelectedRoundtableSkillIds((current) =>
      current.filter((id) => skills.some((skill) => skill.id === id)),
    );
  }, [workflowRoot]);

  React.useEffect(() => {
    let cancelled = false;

    void reloadRoundtableSkills().catch(() => {
      if (!cancelled) {
        setRoundtableSkills([]);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [reloadRoundtableSkills]);

  React.useEffect(() => {
    const handleSkillsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ root?: string }>).detail;
      if (detail?.root && detail.root !== workflowRoot) {
        return;
      }

      void reloadRoundtableSkills().catch(() => {
        setRoundtableSkills([]);
      });
    };

    window.addEventListener("yinian:skills-updated", handleSkillsUpdated);
    return () => {
      window.removeEventListener("yinian:skills-updated", handleSkillsUpdated);
    };
  }, [reloadRoundtableSkills, workflowRoot]);

  return {
    roundtableSkills,
    selectedRoundtableSkillIds,
    setSelectedRoundtableSkillIds,
    selectedRoundtableSkills,
  };
}
