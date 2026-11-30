import * as React from "react";
import type { NuwaExampleDescriptor } from "@/services/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/uix";
import { NuwaDistillTab } from "./nuwa-distill-tab";
import { NuwaImportTab } from "./nuwa-import-tab";
import {
  type NuwaDialogTab,
  type NuwaImportFormState,
  type NuwaPersonaFormState,
} from "./model";

export function NuwaSkillDialog({
  open,
  onOpenChange,
  activeTab,
  onTabChange,
  nuwaForm,
  setNuwaForm,
  nuwaSubmitError,
  onNuwaSubmit,
  isNuwaPending,
  nuwaImportForm,
  setNuwaImportForm,
  nuwaImportError,
  onNuwaImportSubmit,
  isNuwaImportPending,
  examples,
  examplesLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: NuwaDialogTab;
  onTabChange: (tab: NuwaDialogTab) => void;
  nuwaForm: NuwaPersonaFormState;
  setNuwaForm: React.Dispatch<React.SetStateAction<NuwaPersonaFormState>>;
  nuwaSubmitError: string;
  onNuwaSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  isNuwaPending: boolean;
  nuwaImportForm: NuwaImportFormState;
  setNuwaImportForm: React.Dispatch<React.SetStateAction<NuwaImportFormState>>;
  nuwaImportError: string;
  onNuwaImportSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  isNuwaImportPending: boolean;
  examples: NuwaExampleDescriptor[];
  examplesLoading: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-[calc(100vw-2rem)] sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>女娲蒸馏人物</DialogTitle>
          <DialogDescription>
            基于女娲的人物蒸馏结构创建 persona skill。重点提炼表达
            DNA、心智模型、决策启发式、反模式和诚实边界。
          </DialogDescription>
        </DialogHeader>
        <Tabs
          value={activeTab}
          onValueChange={(value) => onTabChange(value as NuwaDialogTab)}
        >
          <TabsList variant="default">
            <TabsTrigger value="distill">蒸馏新人物</TabsTrigger>
            <TabsTrigger value="import">导入已有 SKILL</TabsTrigger>
          </TabsList>

          <TabsContent value="distill" className="mt-4">
            <NuwaDistillTab
              form={nuwaForm}
              setForm={setNuwaForm}
              submitError={nuwaSubmitError}
              onSubmit={onNuwaSubmit}
              isPending={isNuwaPending}
              onCancel={() => onOpenChange(false)}
            />
          </TabsContent>

          <TabsContent value="import" className="mt-4">
            <NuwaImportTab
              form={nuwaImportForm}
              setForm={setNuwaImportForm}
              submitError={nuwaImportError}
              onSubmit={onNuwaImportSubmit}
              isPending={isNuwaImportPending}
              onCancel={() => onOpenChange(false)}
              examples={examples}
              examplesLoading={examplesLoading}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
