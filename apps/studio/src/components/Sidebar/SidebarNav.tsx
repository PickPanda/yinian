import * as React from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { FilePlus2, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { api, type ChatSessionListResponse } from "@/services/client";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/uix";
import { NAV_ITEMS } from "./config";

import { navItem } from "./style";

const SYSTEM_ROOT = "/Users/panda/Documents/Yinian";

function getChatIdFromPath(pathname: string) {
  const match = pathname.match(/^\/start\/([^/?#]+)/);
  const chatId = match?.[1];
  return chatId ? decodeURIComponent(chatId) : undefined;
}

export function SidebarNav() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [sessionList, setSessionList] = React.useState<ChatSessionListResponse>(
    {
      active: [],
      archived: [],
    },
  );
  const [expanded, setExpanded] = React.useState(pathname.startsWith("/start"));
  const [showArchived, setShowArchived] = React.useState(false);
  const [showAllActive, setShowAllActive] = React.useState(false);
  const currentChatId = React.useMemo(
    () => getChatIdFromPath(pathname),
    [pathname],
  );

  const visibleActiveSessions = showAllActive
    ? sessionList.active
    : sessionList.active.slice(0, 5);

  const refreshSessionList = React.useCallback(async () => {
    const sessions = await api.listChats({
      workflowRoot: SYSTEM_ROOT,
      chatScope: "incubating",
    });

    setSessionList(sessions);
  }, []);

  React.useEffect(() => {
    if (pathname.startsWith("/start")) {
      setExpanded(true);
    }
  }, [pathname]);

  React.useEffect(() => {
    void refreshSessionList();

    const handleRefresh = () => {
      void refreshSessionList();
    };

    window.addEventListener("yinian:chat-list-updated", handleRefresh);
    return () => {
      window.removeEventListener("yinian:chat-list-updated", handleRefresh);
    };
  }, [refreshSessionList]);

  function isActive(to: string) {
    if (to === "/") return pathname === "/";
    return pathname === to || pathname.startsWith(`${to}/`);
  }

  async function handleArchive(chatId: string, archived: boolean) {
    await api.archiveChat({
      workflowRoot: SYSTEM_ROOT,
      chatId,
      archived,
      chatScope: "incubating",
    });

    await refreshSessionList();

    if (archived && pathname.startsWith("/start") && currentChatId === chatId) {
      void navigate({
        to: "/start",
      });
    }
  }

  async function handleDelete(chatId: string) {
    await api.deleteChat({
      workflowRoot: SYSTEM_ROOT,
      chatId,
      chatScope: "incubating",
    });

    await refreshSessionList();

    if (pathname.startsWith("/start") && currentChatId === chatId) {
      void navigate({
        to: "/start",
      });
    }
  }

  function handleStartClick() {
    if (!pathname.startsWith("/start")) {
      void navigate({
        to: "/start",
      });
    }
  }

  function renderSessionActions(sessionId: string, archived: boolean) {
    return (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <MoreHorizontal className="h-3.5 w-3.5 cursor-pointer items-center justify-center rounded text-text-muted opacity-0 transition-opacity hover:text-foreground group-hover/item:opacity-100 data-[state=open]:opacity-100" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="z-20 min-w-22 rounded-md ">
          <DropdownMenuItem
            onSelect={() => void handleDelete(sessionId)}
            className="cursor-pointer rounded px-2 py-1.5 text-[12px] text-text-secondary hover:text-foreground focus:bg-(--panel-alt) focus:text-foreground"
          >
            删除
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => void handleArchive(sessionId, !archived)}
            className="cursor-pointer rounded px-2 py-1.5 text-[12px] text-text-secondary hover:text-foreground focus:bg-(--panel-alt) focus:text-foreground"
          >
            {archived ? "恢复" : "归档"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  function renderStartNav() {
    const startItem = NAV_ITEMS[0];
    if (!startItem?.to || !startItem.icon || !startItem.label) {
      return null;
    }

    const active = isActive(startItem.to || "");
    const Icon = startItem.icon;

    return (
      <Collapsible
        open={expanded}
        onOpenChange={setExpanded}
        className="group space-y-1"
      >
        <div className={cn(navItem({ active }), "justify-between")}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              onClick={handleStartClick}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="block truncate overflow-hidden whitespace-nowrap">
                {startItem.label}
              </span>
            </button>
          </CollapsibleTrigger>
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={() =>
                  void navigate({
                    to: "/start",
                  })
                }
                className="inline-flex h-6 w-6 items-center justify-center rounded text-text-muted hover:text-text-primary"
                aria-label="新建会话"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <CollapsibleContent className="overflow-hidden transition-[max-height] duration-180 ease-[cubic-bezier(0.2,0,0,1)] data-[state=closed]:max-h-0 data-[state=open]:max-h-160 motion-reduce:transition-none">
          <div className="space-y-1">
            {visibleActiveSessions.map((session) => {
              const selected =
                pathname.startsWith("/start") && currentChatId === session.id;

              return (
                <div
                  key={session.id}
                  className={cn(
                    "group/item flex items-center gap-3 rounded-sm py-2 pr-3 pl-10 text-[12px] font-medium transition-colors hover:bg-(--panel-alt)",
                    selected
                      ? "bg-(--panel-alt) text-foreground"
                      : "text-(--text-sub)",
                  )}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void navigate({
                        to: "/start/$chatId",
                        params: {
                          chatId: session.id,
                        },
                      })
                    }
                    className={cn(
                      "min-w-0 flex-1 cursor-pointer text-left text-[12px] font-medium",
                      selected
                        ? "text-foreground"
                        : "text-(--text-sub) hover:text-foreground",
                    )}
                  >
                    <span className="block truncate overflow-hidden whitespace-nowrap">
                      {session.title}
                    </span>
                  </button>
                  {renderSessionActions(session.id, false)}
                </div>
              );
            })}

            {showArchived ? (
              <div className="space-y-2">
                {sessionList.archived.map((session) => (
                  <div
                    key={session.id}
                    className="group/item flex items-center gap-3 rounded-sm py-2 pr-3 pl-10 text-[12px] font-medium text-(--text-sub) transition-colors hover:bg-(--panel-alt)"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void navigate({
                          to: "/start/$chatId",
                          params: {
                            chatId: session.id,
                          },
                        })
                      }
                      className="min-w-0 flex-1 cursor-pointer text-left text-[12px] font-medium text-(--text-sub) hover:text-foreground"
                    >
                      <span className="block truncate overflow-hidden whitespace-nowrap">
                        {session.title}
                      </span>
                    </button>
                    {renderSessionActions(session.id, true)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <nav className="flex-1 space-y-1">
      {renderStartNav()}
      {NAV_ITEMS.slice(1).map((group) => {
        if (group.children) {
          return (
            <React.Fragment key={group.groupName}>
              <div className="px-3 mb-2">
                <span className="text-[10px] font-bold text-(--text-dim) uppercase tracking-widest">
                  {group.groupName}
                </span>
              </div>
              {group.children.map((item) => {
                const active = isActive(item.to || "");
                const Icon = item.icon!;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={navItem({ active })}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </React.Fragment>
          );
        }
        const active = isActive(group.to || "");
        const Icon = group.icon!;
        return (
          <Link
            key={group.to}
            to={group.to}
            aria-current={active ? "page" : undefined}
            className={navItem({ active })}
          >
            <Icon className="w-4 h-4" />
            {group.label}
          </Link>
        );
      })}
    </nav>
  );
}
