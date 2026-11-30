import { CreateSkillDialog } from "@/components/SkillsRegistry/create-skill-dialog";
import { type SkillTab } from "@/components/SkillsRegistry/model";
import { NuwaSkillDialog } from "@/components/SkillsRegistry/nuwa-skill-dialog";
import { SkillsHeader } from "@/components/SkillsRegistry/skills-header";
import { SkillsSections } from "@/components/SkillsRegistry/skills-sections";
import { useSkillsPageController } from "@/components/SkillsRegistry/use-skills-page-controller";
import { useProjectStore } from "@/store/project";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/uix";

export function SkillsPage() {
  const { currentProject } = useProjectStore();
  const root = currentProject?.root;
  const controller = useSkillsPageController(root);

  return (
    <div className="space-y-6">
      <SkillsHeader
        currentProjectName={currentProject?.name}
        root={root}
        scopeCounts={controller.scopeCounts}
        onOpenNuwaDialog={controller.openNuwaDialog}
        onOpenCreateDialog={controller.openCreateDialog}
      />

      <Tabs
        value={controller.activeTab}
        onValueChange={(value) => controller.setActiveTab(value as SkillTab)}
      >
        <TabsList variant="default">
          <TabsTrigger value="all">全部 ({controller.counts.all})</TabsTrigger>
          <TabsTrigger value="persona">
            人物 ({controller.counts.persona})
          </TabsTrigger>
          <TabsTrigger value="capability">
            技能 ({controller.counts.capability})
          </TabsTrigger>
          <TabsTrigger value="tool">
            第三方工具 ({controller.counts.tool})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={controller.activeTab} className="mt-4">
          <SkillsSections
            isLoading={controller.registryQuery.isLoading}
            isError={controller.registryQuery.isError}
            sections={controller.groupedSkills}
          />
        </TabsContent>
      </Tabs>

      <CreateSkillDialog
        open={controller.dialogOpen}
        onOpenChange={controller.setDialogOpen}
        form={controller.form}
        setForm={controller.setForm}
        setIdTouched={controller.setIdTouched}
        submitError={controller.submitError}
        setSubmitError={controller.setSubmitError}
        onSubmit={controller.handleSubmit}
        isPending={controller.createMutation.isPending}
        installedSkills={controller.installedSkillsQuery.data?.skills ?? []}
        installedSkillsLoading={controller.installedSkillsQuery.isLoading}
      />

      <NuwaSkillDialog
        open={controller.nuwaDialogOpen}
        onOpenChange={controller.setNuwaDialogOpen}
        activeTab={controller.nuwaDialogTab}
        onTabChange={controller.setNuwaDialogTab}
        nuwaForm={controller.nuwaForm}
        setNuwaForm={controller.setNuwaForm}
        nuwaSubmitError={controller.nuwaSubmitError}
        onNuwaSubmit={controller.handleNuwaSubmit}
        isNuwaPending={controller.createNuwaMutation.isPending}
        nuwaImportForm={controller.nuwaImportForm}
        setNuwaImportForm={controller.setNuwaImportForm}
        nuwaImportError={controller.nuwaImportError}
        onNuwaImportSubmit={controller.handleNuwaImportSubmit}
        isNuwaImportPending={controller.importNuwaExampleMutation.isPending}
        examples={controller.nuwaExamplesQuery.data?.examples ?? []}
        examplesLoading={controller.nuwaExamplesQuery.isLoading}
      />
    </div>
  );
}
