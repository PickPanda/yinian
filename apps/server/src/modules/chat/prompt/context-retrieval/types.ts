export type PromptRetrievalItemKind = "message" | "state" | "artifact";

export type PromptRetrievalItem = {
  id: string;
  kind: PromptRetrievalItemKind;
  label: string;
  text: string;
  priority?: number;
};

export type RetrievedPromptContextEntry = {
  id: string;
  kind: PromptRetrievalItemKind;
  label: string;
  text: string;
  score: number;
};

export type RetrievedPromptContext = {
  entries: RetrievedPromptContextEntry[];
};
