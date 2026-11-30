import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from "react";
import {
  AtSign,
  ChevronDown,
  Mic,
  Send,
  Sparkles,
  Layers3,
} from "lucide-react";
import { Button } from "@/uix";
import { cn } from "@/lib/utils";
import { PersonaSelector } from "./PersonaSelector";
import { ChatInputTopbar } from "./Topbar";
import { actions, bottom, button, chevron, textarea, wrapper } from "./style";

type MentionOption = {
  id: string;
  name: string;
  title?: string;
  description?: string;
};

type SelectionRange = {
  start: number;
  end: number;
};

export interface ChatInputProps {
  onSend?: () => void;
  onAttach?: () => void;
  onMention?: () => void;
  onInsertMention?: (skillName: string) => void;
  onValueChange?: (value: string) => void;
  onMic?: () => void;
  mode?: "craft" | "plan" | "ask";
  model?: string;
  disabled?: boolean;
  mentionOptions?: MentionOption[];
  value?: string;
  placeholder?: string;
}

const MODE_LABELS: Record<string, string> = {
  craft: "Craft",
  plan: "Plan",
  ask: "Ask",
};

export const ChatInput = forwardRef<HTMLDivElement, ChatInputProps>(
  (
    {
      onSend,
      onAttach,
      onMention,
      onInsertMention,
      onValueChange,
      onMic,
      mode = "craft",
      model = "Auto",
      disabled = false,
      mentionOptions = [],
      placeholder = "输入消息...",
      value: externalValue,
    },
    ref,
  ) => {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const pendingSelectionRef = useRef<SelectionRange | null>(null);
    const [internalValue, setInternalValue] = useState("");
    const [selectionRange, setSelectionRange] = useState<SelectionRange>({
      start: 0,
      end: 0,
    });
    const [mentionQuery, setMentionQuery] = useState("");
    const [mentionOpen, setMentionOpen] = useState(false);
    const [activeMentionIndex, setActiveMentionIndex] = useState(0);
    const [mentionStart, setMentionStart] = useState<number | null>(null);
    const [pickerPosition, setPickerPosition] = useState({ top: 12, left: 12 });
    const currentValue =
      externalValue === undefined ? internalValue : String(externalValue);
    const selectorEnabled = mentionOptions.length > 0;
    const caretIndex = selectionRange.end;

    useImperativeHandle(ref, () => editorRef.current as HTMLDivElement, []);

    const filteredMentionOptions = useMemo(() => {
      const query = mentionQuery.trim().toLowerCase();
      const normalized = mentionOptions.filter((option) => {
        if (!query) return true;
        return (
          option.name.toLowerCase().includes(query) ||
          option.id.toLowerCase().includes(query) ||
          String(option.title ?? "")
            .toLowerCase()
            .includes(query)
        );
      });

      return normalized.slice(0, 8);
    }, [mentionOptions, mentionQuery]);

    const mentionRanges = useMemo(
      () => buildMentionRanges(currentValue, mentionOptions),
      [currentValue, mentionOptions],
    );

    const selectedMentionRange = useMemo(
      () =>
        mentionRanges.find(
          (range) =>
            range.start === selectionRange.start &&
            range.end === selectionRange.end,
        ) ?? null,
      [mentionRanges, selectionRange.end, selectionRange.start],
    );

    useEffect(() => {
      if (!mentionOpen) {
        setActiveMentionIndex(0);
        return;
      }

      if (activeMentionIndex >= filteredMentionOptions.length) {
        setActiveMentionIndex(0);
      }
    }, [activeMentionIndex, filteredMentionOptions.length, mentionOpen]);

    useLayoutEffect(() => {
      const root = editorRef.current;
      if (!root) return;

      const domValue = readEditorPlainText(root);
      if (domValue === currentValue && root.childNodes.length > 0) {
        return;
      }

      renderEditorValue(root, currentValue, mentionOptions);
    }, [currentValue, mentionOptions]);

    useLayoutEffect(() => {
      const root = editorRef.current;
      const nextSelection = pendingSelectionRef.current;
      if (!root || !nextSelection) return;

      pendingSelectionRef.current = null;
      focusAndRestoreSelection(root, nextSelection);
    }, [currentValue]);

    useLayoutEffect(() => {
      if (!mentionOpen) return;

      const root = editorRef.current;
      if (!root) return;

      const selection = window.getSelection();
      const range =
        selection &&
        selection.rangeCount > 0 &&
        root.contains(selection.anchorNode)
          ? selection.getRangeAt(0).cloneRange()
          : null;
      const rect =
        range?.getClientRects()[0] ?? range?.getBoundingClientRect() ?? null;
      const rootRect = root.getBoundingClientRect();

      setPickerPosition({
        top: Math.max(
          8,
          (rect ? rect.bottom - rootRect.top : 12) + root.scrollTop + 8,
        ),
        left: Math.max(
          8,
          Math.min(
            rect ? rect.left - rootRect.left + root.scrollLeft : 12,
            root.clientWidth - 260,
          ),
        ),
      });
    }, [mentionOpen, selectionRange.end, currentValue]);

    const closeMentionPicker = () => {
      setMentionOpen(false);
      setMentionQuery("");
      setMentionStart(null);
    };

    const syncMentionState = (nextValue: string, nextCaretIndex: number) => {
      if (!selectorEnabled) {
        closeMentionPicker();
        return;
      }

      const prefix = nextValue.slice(0, nextCaretIndex);
      const match = prefix.match(/(?:^|\s)@([^\s@]*)$/);
      if (!match) {
        closeMentionPicker();
        return;
      }

      setMentionOpen(true);
      setMentionQuery(match[1] ?? "");
      setMentionStart(nextCaretIndex - (match[1]?.length ?? 0) - 1);
    };

    const commitSelectionState = (
      nextValue: string,
      nextSelection: SelectionRange,
    ) => {
      setSelectionRange(nextSelection);

      if (nextSelection.start === nextSelection.end) {
        syncMentionState(nextValue, nextSelection.end);
        return;
      }

      closeMentionPicker();
    };

    const updateValue = (
      nextValue: string,
      nextSelection?: SelectionRange | number,
    ) => {
      if (externalValue === undefined) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
      if (typeof nextSelection === "number") {
        pendingSelectionRef.current = {
          start: nextSelection,
          end: nextSelection,
        };
      } else if (nextSelection) {
        pendingSelectionRef.current = nextSelection;
      }
    };

    const handleEditorInput = (
      e: Parameters<NonNullable<HTMLAttributes<HTMLDivElement>["onInput"]>>[0],
    ) => {
      const nextValue = readEditorPlainText(e.currentTarget);
      const rawSelection =
        getSelectionOffsets(e.currentTarget) ??
        ({
          start: nextValue.length,
          end: nextValue.length,
        } satisfies SelectionRange);
      const normalizedSelection = normalizeSelectionRange(
        rawSelection.start,
        rawSelection.end,
        buildMentionRanges(nextValue, mentionOptions),
      );

      if (externalValue === undefined) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
      pendingSelectionRef.current = null;
      commitSelectionState(nextValue, normalizedSelection);
    };

    const updateSelectionFromDom = () => {
      const root = editorRef.current;
      if (!root) return;

      const rawSelection = getSelectionOffsets(root);
      if (!rawSelection) return;

      const normalizedSelection = normalizeSelectionRange(
        rawSelection.start,
        rawSelection.end,
        mentionRanges,
      );

      if (
        normalizedSelection.start !== rawSelection.start ||
        normalizedSelection.end !== rawSelection.end
      ) {
        focusAndRestoreSelection(root, normalizedSelection);
      }

      commitSelectionState(currentValue, normalizedSelection);
    };

    const handleMentionInsert = (option: MentionOption) => {
      const start = mentionStart ?? selectionRange.start;
      const end = selectionRange.end;
      const nextValue =
        currentValue.slice(0, start) +
        `@${option.name} ` +
        currentValue.slice(end);
      const nextCaretIndex = start + option.name.length + 2;
      const nextSelection = {
        start: nextCaretIndex,
        end: nextCaretIndex,
      };

      updateValue(nextValue, nextSelection);
      setSelectionRange(nextSelection);
      onInsertMention?.(option.name);
      closeMentionPicker();
    };

    const handleBeforeInput = (
      e: Parameters<
        NonNullable<HTMLAttributes<HTMLDivElement>["onBeforeInput"]>
      >[0],
    ) => {
      const nativeEvent = e.nativeEvent as InputEvent;
      const inputType = nativeEvent.inputType ?? "";

      if (
        inputType === "deleteContentBackward" ||
        inputType === "deleteContentForward"
      ) {
        return;
      }

      if (
        selectedMentionRange ||
        selectionTouchesMention(
          selectionRange.start,
          selectionRange.end,
          mentionRanges,
        )
      ) {
        e.preventDefault();
      }
    };

    const handleInsertMentionTrigger = () => {
      if (!selectorEnabled) {
        onMention?.();
        return;
      }

      const nextCaretIndex = snapCaretIndex(selectionRange.end, mentionRanges);
      const nextSelection = {
        start: nextCaretIndex,
        end: nextCaretIndex,
      };

      pendingSelectionRef.current = nextSelection;
      setSelectionRange(nextSelection);
      setMentionQuery("");
      setMentionStart(nextCaretIndex);
      window.requestAnimationFrame(() => {
        const root = editorRef.current;
        if (!root) return;
        focusAndRestoreSelection(root, nextSelection);
        setMentionOpen((current) => !current);
      });
      onMention?.();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (selectedMentionRange && e.key === "ArrowLeft" && !e.shiftKey) {
        e.preventDefault();
        const nextSelection = {
          start: selectedMentionRange.start,
          end: selectedMentionRange.start,
        };
        pendingSelectionRef.current = nextSelection;
        setSelectionRange(nextSelection);
        return;
      }

      if (selectedMentionRange && e.key === "ArrowRight" && !e.shiftKey) {
        e.preventDefault();
        const nextSelection = {
          start: selectedMentionRange.end,
          end: selectedMentionRange.end,
        };
        pendingSelectionRef.current = nextSelection;
        setSelectionRange(nextSelection);
        return;
      }

      if (!selectedMentionRange && e.key === "ArrowLeft" && !e.shiftKey) {
        const range = mentionRanges.find((item) => item.end === caretIndex);
        if (range) {
          e.preventDefault();
          const nextSelection = { start: range.start, end: range.end };
          pendingSelectionRef.current = nextSelection;
          setSelectionRange(nextSelection);
          closeMentionPicker();
          return;
        }
      }

      if (!selectedMentionRange && e.key === "ArrowRight" && !e.shiftKey) {
        const range = mentionRanges.find((item) => item.start === caretIndex);
        if (range) {
          e.preventDefault();
          const nextSelection = { start: range.start, end: range.end };
          pendingSelectionRef.current = nextSelection;
          setSelectionRange(nextSelection);
          closeMentionPicker();
          return;
        }
      }

      if (e.key === "Backspace") {
        const range =
          selectedMentionRange ??
          findMentionRangeForDeletion(caretIndex, "backward", mentionRanges);
        if (range) {
          e.preventDefault();
          const nextValue =
            currentValue.slice(0, range.start) + currentValue.slice(range.end);
          const nextSelection = { start: range.start, end: range.start };
          updateValue(nextValue, nextSelection);
          setSelectionRange(nextSelection);
          closeMentionPicker();
          return;
        }
      }

      if (e.key === "Delete") {
        const range =
          selectedMentionRange ??
          findMentionRangeForDeletion(caretIndex, "forward", mentionRanges);
        if (range) {
          e.preventDefault();
          const nextValue =
            currentValue.slice(0, range.start) + currentValue.slice(range.end);
          const nextSelection = { start: range.start, end: range.start };
          updateValue(nextValue, nextSelection);
          setSelectionRange(nextSelection);
          closeMentionPicker();
          return;
        }
      }

      if (mentionOpen && filteredMentionOptions.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveMentionIndex((current) =>
            current + 1 >= filteredMentionOptions.length ? 0 : current + 1,
          );
          return;
        }

        if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveMentionIndex((current) =>
            current - 1 < 0 ? filteredMentionOptions.length - 1 : current - 1,
          );
          return;
        }

        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const nextOption = filteredMentionOptions[activeMentionIndex];
          if (nextOption) {
            handleMentionInsert(nextOption);
          }
          return;
        }
      }

      if (mentionOpen && e.key === "Escape") {
        e.preventDefault();
        closeMentionPicker();
        return;
      }

      if (e.key === "Enter" && !e.shiftKey && currentValue.trim()) {
        e.preventDefault();
        onSend?.();
      }
    };

    return (
      <div className={wrapper({ disabled })}>
        <ChatInputTopbar onAttach={onAttach} disabled={disabled} />

        <div className="relative">
          {!currentValue ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 text-[14.5px] leading-[1.55] text-text-dim"
            >
              {placeholder}
            </div>
          ) : null}

          <div
            ref={editorRef}
            role="textbox"
            aria-multiline="true"
            contentEditable={!disabled}
            suppressContentEditableWarning
            spellCheck={false}
            onBeforeInput={handleBeforeInput}
            onInput={handleEditorInput}
            onKeyDown={handleKeyDown}
            onMouseUp={updateSelectionFromDom}
            onKeyUp={updateSelectionFromDom}
            onFocus={updateSelectionFromDom}
            className={cn(
              textarea(),
              "relative z-10 overflow-y-auto whitespace-pre-wrap wrap-break-word outline-none selection:bg-accent-soft/60",
              disabled && "pointer-events-none",
            )}
          />
        </div>

        <div className={bottom()}>
          <div className={actions({ align: "left" })}>
            <PersonaSelector
              options={mentionOptions}
              filteredOptions={filteredMentionOptions}
              open={selectorEnabled && mentionOpen}
              activeIndex={activeMentionIndex}
              anchorPosition={pickerPosition}
              disabled={disabled}
              onOpenChange={(open) => {
                setMentionOpen(open);
                if (!open) {
                  closeMentionPicker();
                }
              }}
              onSelectOption={handleMentionInsert}
              onCloseAutoFocus={() => editorRef.current?.focus()}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleInsertMentionTrigger}
                disabled={disabled}
                aria-label="提及人物"
                className={button({ variant: "icon" })}
              >
                <AtSign className="h-4 w-4" strokeWidth={1.8} />
              </Button>
            </PersonaSelector>
            <Button
              type="button"
              variant="ghost"
              size="small"
              disabled={disabled}
              className={button({ variant: "select" })}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{MODE_LABELS[mode] ?? mode}</span>
              <ChevronDown className={chevron()} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="small"
              disabled={disabled}
              className={button({ variant: "select" })}
            >
              <Layers3 className="h-3.5 w-3.5" />
              <span>{model}</span>
              <ChevronDown className={chevron()} />
            </Button>
          </div>

          <div className={actions({ align: "right" })}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={button({ variant: "iconRight", clickable: !!onMic })}
              onClick={onMic}
              disabled={!onMic || disabled}
              aria-label="语音输入"
            >
              <Mic className="h-4 w-4" strokeWidth={1.8} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={button({
                variant: "iconRight",
                active: !!currentValue.trim(),
              })}
              onClick={() => currentValue.trim() && onSend?.()}
              disabled={disabled || !currentValue.trim()}
              aria-label="发送"
            >
              <Send className="h-4 w-4" strokeWidth={1.8} />
            </Button>
          </div>
        </div>
      </div>
    );
  },
);

ChatInput.displayName = "ChatInput";

function buildDisplaySegments(value: string, mentionOptions: MentionOption[]) {
  if (!value) {
    return [];
  }

  const knownMentions = new Set<string>();
  for (const option of mentionOptions) {
    knownMentions.add(`@${option.name}`);
    knownMentions.add(`@${option.id}`);
  }

  const segments: Array<{
    kind: "text" | "mention";
    text: string;
    start: number;
    end: number;
  }> = [];
  let lastIndex = 0;
  const regex = /@[^\s@]+/g;

  for (const match of value.matchAll(regex)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({
        kind: "text",
        text: value.slice(lastIndex, index),
        start: lastIndex,
        end: index,
      });
    }

    segments.push({
      kind: knownMentions.has(token) ? "mention" : "text",
      text: token,
      start: index,
      end: index + token.length,
    });
    lastIndex = index + token.length;
  }

  if (lastIndex < value.length) {
    segments.push({
      kind: "text",
      text: value.slice(lastIndex),
      start: lastIndex,
      end: value.length,
    });
  }

  return segments;
}

function renderEditorValue(
  root: HTMLElement,
  value: string,
  mentionOptions: MentionOption[],
) {
  const documentRef = root.ownerDocument;
  const fragment = documentRef.createDocumentFragment();
  const segments = buildDisplaySegments(value, mentionOptions);

  for (const segment of segments) {
    if (segment.kind === "mention") {
      const mention = documentRef.createElement("span");
      mention.dataset.mentionToken = segment.text;
      mention.contentEditable = "false";
      mention.className =
        "inline-flex rounded-lg text-[12px] bg-[var(--bg-overlay-l3)] px-2 py-0 text-text-primary";
      mention.textContent = segment.text;
      fragment.appendChild(mention);
      continue;
    }

    appendTextWithBreaks(documentRef, fragment, segment.text);
  }

  if (!segments.length) {
    fragment.appendChild(documentRef.createTextNode(""));
  }

  root.replaceChildren(fragment);
}

function appendTextWithBreaks(
  documentRef: Document,
  fragment: DocumentFragment,
  text: string,
) {
  const parts = text.split("\n");

  parts.forEach((part, index) => {
    if (part) {
      fragment.appendChild(documentRef.createTextNode(part));
    }

    if (index < parts.length - 1) {
      fragment.appendChild(documentRef.createElement("br"));
    }
  });
}

function buildMentionRanges(value: string, mentionOptions: MentionOption[]) {
  const validTokens = new Set<string>();
  for (const option of mentionOptions) {
    validTokens.add(`@${option.name}`);
    validTokens.add(`@${option.id}`);
  }

  const ranges: Array<{ start: number; end: number; token: string }> = [];
  const regex = /@[^\s@]+/g;

  for (const match of value.matchAll(regex)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (!validTokens.has(token)) {
      continue;
    }

    ranges.push({
      start: index,
      end: index + token.length,
      token,
    });
  }

  return ranges;
}

function readEditorPlainText(root: HTMLElement) {
  const parts: string[] = [];

  for (const node of root.childNodes) {
    appendNodeText(node, parts);
  }

  return parts.join("").replace(/\u00a0/g, " ");
}

function appendNodeText(node: Node, parts: string[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    parts.push(node.textContent ?? "");
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return;
  }

  const element = node as HTMLElement;
  const mentionToken = element.dataset.mentionToken;
  if (mentionToken) {
    parts.push(mentionToken);
    return;
  }

  if (element.tagName === "BR") {
    parts.push("\n");
    return;
  }

  for (const child of element.childNodes) {
    appendNodeText(child, parts);
  }
}

function getSelectionOffsets(root: HTMLElement): SelectionRange | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);
  if (
    !root.contains(range.startContainer) ||
    !root.contains(range.endContainer)
  ) {
    return null;
  }

  return {
    start: getTextOffset(root, range.startContainer, range.startOffset),
    end: getTextOffset(root, range.endContainer, range.endOffset),
  };
}

function getTextOffset(root: HTMLElement, container: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(root);
  range.setEnd(container, offset);
  const fragment = range.cloneContents();
  const parts: string[] = [];

  for (const child of fragment.childNodes) {
    appendNodeText(child, parts);
  }

  return parts.join("").replace(/\u00a0/g, " ").length;
}

function focusAndRestoreSelection(
  root: HTMLElement,
  selection: SelectionRange,
) {
  const nextRange = document.createRange();
  const start = resolveDomPosition(root, selection.start);
  const end = resolveDomPosition(root, selection.end);
  const browserSelection = window.getSelection();

  root.focus();
  nextRange.setStart(start.node, start.offset);
  nextRange.setEnd(end.node, end.offset);
  browserSelection?.removeAllRanges();
  browserSelection?.addRange(nextRange);
}

function resolveDomPosition(root: HTMLElement, offset: number) {
  let remaining = offset;

  for (let index = 0; index < root.childNodes.length; index += 1) {
    const node = root.childNodes[index]!;

    if (node.nodeType === Node.TEXT_NODE) {
      const textLength = node.textContent?.length ?? 0;
      if (remaining <= textLength) {
        return { node, offset: remaining };
      }
      remaining -= textLength;
      continue;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const mentionToken = element.dataset.mentionToken;

      if (mentionToken) {
        if (remaining <= mentionToken.length) {
          return {
            node: root,
            offset: remaining <= mentionToken.length / 2 ? index : index + 1,
          };
        }

        remaining -= mentionToken.length;
        continue;
      }

      if (element.tagName === "BR") {
        if (remaining === 0) {
          return { node: root, offset: index };
        }
        remaining -= 1;
      }
    }
  }

  return { node: root, offset: root.childNodes.length };
}

function snapCaretIndex(
  caretIndex: number,
  mentionRanges: Array<{ start: number; end: number }>,
) {
  for (const range of mentionRanges) {
    if (caretIndex > range.start && caretIndex < range.end) {
      const midpoint = (range.start + range.end) / 2;
      return caretIndex <= midpoint ? range.start : range.end;
    }
  }

  return caretIndex;
}

function findMentionRangeForDeletion(
  caretIndex: number,
  direction: "backward" | "forward",
  mentionRanges: Array<{ start: number; end: number }>,
) {
  return mentionRanges.find((range) => {
    if (caretIndex > range.start && caretIndex < range.end) {
      return true;
    }

    if (direction === "backward") {
      return caretIndex === range.end;
    }

    return caretIndex === range.start;
  });
}

function normalizeSelectionRange(
  selectionStart: number,
  selectionEnd: number,
  mentionRanges: Array<{ start: number; end: number }>,
) {
  if (selectionStart === selectionEnd) {
    const containingRange = mentionRanges.find(
      (range) => selectionStart > range.start && selectionStart < range.end,
    );

    if (containingRange) {
      return {
        start: containingRange.start,
        end: containingRange.end,
      };
    }

    return {
      start: selectionStart,
      end: selectionEnd,
    };
  }

  const overlappingRanges = mentionRanges.filter(
    (range) => selectionStart < range.end && selectionEnd > range.start,
  );

  if (!overlappingRanges.length) {
    return {
      start: selectionStart,
      end: selectionEnd,
    };
  }

  return {
    start: Math.min(selectionStart, overlappingRanges[0]!.start),
    end: Math.max(
      selectionEnd,
      overlappingRanges[overlappingRanges.length - 1]!.end,
    ),
  };
}

function selectionTouchesMention(
  selectionStart: number,
  selectionEnd: number,
  mentionRanges: Array<{ start: number; end: number }>,
) {
  if (selectionStart === selectionEnd) {
    return mentionRanges.some(
      (range) => selectionStart > range.start && selectionStart < range.end,
    );
  }

  return mentionRanges.some(
    (range) => selectionStart < range.end && selectionEnd > range.start,
  );
}

export default ChatInput;
