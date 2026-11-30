import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/client";
import { buildSkillRuntimePayload, buildSkillSections, EMPTY_FORM, EMPTY_NUWA_FORM, EMPTY_NUWA_IMPORT_FORM, getSkillCounts, getSkillScopeCounts, type NuwaImportFormState, type NuwaPersonaFormState, parseRuntimeFilesText, slugifySkillId, type SkillFormState, type SkillTab } from "./model";

export function useSkillsPageController(root?: string) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = React.useState<SkillTab>("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [nuwaDialogOpen, setNuwaDialogOpen] = React.useState(false);
  const [nuwaDialogTab, setNuwaDialogTab] = React.useState<"distill" | "import">("distill");
  const [form, setForm] = React.useState<SkillFormState>(EMPTY_FORM);
  const [nuwaForm, setNuwaForm] = React.useState<NuwaPersonaFormState>(EMPTY_NUWA_FORM);
  const [nuwaImportForm, setNuwaImportForm] = React.useState<NuwaImportFormState>(EMPTY_NUWA_IMPORT_FORM);
  const [idTouched, setIdTouched] = React.useState(false);
  const [submitError, setSubmitError] = React.useState("");
  const [nuwaSubmitError, setNuwaSubmitError] = React.useState("");
  const [nuwaImportError, setNuwaImportError] = React.useState("");

  const registryQuery = useQuery({
    queryKey: ["skill-registry", root],
    queryFn: () => api.skillRegistry({ root }),
    enabled: true,
  });
  const installedSkillsQuery = useQuery({
    queryKey: ["installed-skill-registry"],
    queryFn: () => api.installedSkillRegistry(),
    enabled: dialogOpen,
  });
  const nuwaExamplesQuery = useQuery({
    queryKey: ["nuwa-examples"],
    queryFn: () => api.nuwaExamples(),
    enabled: nuwaDialogOpen,
  });
  React.useEffect(() => {
    if (!idTouched) {
      setForm((current) => ({
        ...current,
        id: slugifySkillId(current.name),
      }));
    }
  }, [form.name, idTouched]);
  const notifySkillsUpdated = React.useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("yinian:skills-updated", {
        detail: { root },
      }),
    );
  }, [root]);
  const invalidateSkillQueries = React.useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["skill-registry", root],
    });
    await queryClient.invalidateQueries({
      queryKey: ["roundtable-skills", root],
    });
  }, [queryClient, root]);
  const createMutation = useMutation({
    mutationFn: async (payload: SkillFormState) =>
      api.createSkillRegistryEntry({
        root,
        id: payload.id,
        name: payload.name,
        kind: payload.kind,
        title: payload.title,
        category: payload.category,
        description: payload.description,
        prompt: payload.prompt,
        runtime: buildSkillRuntimePayload(payload),
        style: payload.style,
        enabled: payload.enabled,
        avatar: payload.avatar || undefined,
      }),
    onSuccess: async () => {
      setDialogOpen(false);
      setForm(EMPTY_FORM);
      setIdTouched(false);
      setSubmitError("");
      await invalidateSkillQueries();
      notifySkillsUpdated();
    },
    onError: (error) => {
      setSubmitError(
        error instanceof Error ? error.message : "创建 Skill 失败",
      );
    },
  });
  const createNuwaMutation = useMutation({
    mutationFn: async (payload: NuwaPersonaFormState) =>
      api.createNuwaPersonaSkill({
        root,
        name: payload.name,
        focus: payload.focus || undefined,
        useCase: payload.useCase || undefined,
        sourceNotes: payload.sourceNotes || undefined,
      }),
    onSuccess: async () => {
      setNuwaDialogOpen(false);
      setNuwaForm(EMPTY_NUWA_FORM);
      setNuwaSubmitError("");
      setActiveTab("persona");
      await invalidateSkillQueries();
      notifySkillsUpdated();
    },
    onError: (error) => {
      setNuwaSubmitError(
        error instanceof Error ? error.message : "女娲蒸馏人物失败",
      );
    },
  });
  const importNuwaExampleMutation = useMutation({
    mutationFn: async (payload: NuwaImportFormState) =>
      api.importNuwaExampleSkill({
        root,
        example_id: payload.exampleId,
        id: payload.id,
        name: payload.name,
        title: payload.title,
        category: payload.category,
        description: payload.description,
        prompt: payload.prompt,
        style: payload.style,
        avatar: payload.avatar || undefined,
      }),
    onSuccess: async () => {
      setNuwaDialogOpen(false);
      setNuwaDialogTab("distill");
      setNuwaImportForm(EMPTY_NUWA_IMPORT_FORM);
      setNuwaImportError("");
      setActiveTab("persona");
      await invalidateSkillQueries();
      await queryClient.invalidateQueries({
        queryKey: ["installed-skill-registry"],
      });
      notifySkillsUpdated();
    },
    onError: (error) => {
      setNuwaImportError(
        error instanceof Error ? error.message : "导入已有 SKILL 失败",
      );
    },
  });
  const skills = React.useMemo(
    () =>
      (registryQuery.data?.skills ?? []).filter(
        (skill) => skill.visibility !== "internal",
      ),
    [registryQuery.data?.skills],
  );
  const filteredSkills = React.useMemo(
    () =>
      activeTab === "all"
        ? skills
        : skills.filter((skill) => skill.kind === activeTab),
    [activeTab, skills],
  );
  const groupedSkills = React.useMemo(
    () => buildSkillSections(filteredSkills),
    [filteredSkills],
  );
  const handleSubmit = React.useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!form.id.trim() || !form.name.trim() || !form.title.trim()) {
        setSubmitError("请至少填写 ID、名称和标题。");
        return;
      }
      if (!form.prompt.trim()) {
        setSubmitError("请填写 prompt / 使用说明。");
        return;
      }
      if (form.runtimeType === "installed" && !form.runtimeSkillId.trim()) {
        setSubmitError("installed runtime 需要填写已安装 Skill ID。");
        return;
      }
      if (form.runtimeType === "installed") {
        try {
          parseRuntimeFilesText(form.runtimeFilesText);
        } catch (error) {
          setSubmitError(
            error instanceof Error
              ? error.message
              : "runtime files 格式不正确。",
          );
          return;
        }
      }
      setSubmitError("");
      createMutation.mutate(form);
    },
    [createMutation, form],
  );
  const handleNuwaSubmit = React.useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!nuwaForm.name.trim()) {
        setNuwaSubmitError("请先填写你想蒸馏的人物名。");
        return;
      }
      setNuwaSubmitError("");
      createNuwaMutation.mutate(nuwaForm);
    },
    [createNuwaMutation, nuwaForm],
  );
  const handleNuwaImportSubmit = React.useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!nuwaImportForm.exampleId.trim()) {
        setNuwaImportError("请先选择一个已有人物 SKILL。");
        return;
      }
      if (
        !nuwaImportForm.id.trim() ||
        !nuwaImportForm.name.trim() ||
        !nuwaImportForm.title.trim()
      ) {
        setNuwaImportError("请至少填写 ID、名称和标题。");
        return;
      }
      if (!nuwaImportForm.description.trim() || !nuwaImportForm.prompt.trim()) {
        setNuwaImportError("请补全描述和 prompt。");
        return;
      }
      setNuwaImportError("");
      importNuwaExampleMutation.mutate(nuwaImportForm);
    },
    [importNuwaExampleMutation, nuwaImportForm],
  );
  const openCreateDialog = React.useCallback(() => {
    setForm(EMPTY_FORM);
    setIdTouched(false);
    setSubmitError("");
    setDialogOpen(true);
  }, []);
  const openNuwaDialog = React.useCallback(() => {
    setNuwaForm(EMPTY_NUWA_FORM);
    setNuwaImportForm(EMPTY_NUWA_IMPORT_FORM);
    setNuwaDialogTab("distill");
    setNuwaSubmitError("");
    setNuwaImportError("");
    setNuwaDialogOpen(true);
  }, []);

  return {
    activeTab,
    setActiveTab,
    dialogOpen,
    setDialogOpen,
    nuwaDialogOpen,
    setNuwaDialogOpen,
    nuwaDialogTab,
    setNuwaDialogTab,
    form,
    setForm,
    setIdTouched,
    submitError,
    setSubmitError,
    nuwaForm,
    setNuwaForm,
    nuwaSubmitError,
    nuwaImportForm,
    setNuwaImportForm,
    nuwaImportError,
    registryQuery,
    installedSkillsQuery,
    nuwaExamplesQuery,
    groupedSkills,
    counts: getSkillCounts(skills),
    scopeCounts: getSkillScopeCounts(skills),
    openCreateDialog,
    openNuwaDialog,
    handleSubmit,
    handleNuwaSubmit,
    handleNuwaImportSubmit,
    createMutation,
    createNuwaMutation,
    importNuwaExampleMutation,
  };
}
