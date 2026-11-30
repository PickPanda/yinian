import * as React from "react"
import { Badge } from "@/uix"
import { Button } from "@/uix"
import { Input } from "@/uix"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/uix"
import { cn } from "@/lib/utils"
import { Mic, Send, Sparkles, Plus } from "lucide-react"

type Message = {
  id: string
  role: "user" | "ai"
  content: string
  status?: "draft" | "accepted"
  at?: string
}

export function ChangelogPanel({
  entries,
  initialMessages,
}: {
  entries: Array<{ id: string; dateLabel: string; title: string; version?: string; status?: string }>
  initialMessages?: Message[]
}) {
  const [messages, setMessages] = React.useState<Message[]>(() => initialMessages ?? [])
  const [text, setText] = React.useState("")
  const [activeEntryId, setActiveEntryId] = React.useState<string | null>(() => (entries[0]?.id ?? null))

  const handleSend = () => {
    const v = text.trim()
    if (!v) return
    const now = new Date()
    const user: Message = {
      id: `m_${now.getTime()}_u`,
      role: "user",
      content: v,
      at: now.toISOString(),
    }
    setMessages((prev) => [...prev, user])
    setText("")

    const aiDraft: Message = {
      id: `m_${now.getTime()}_a`,
      role: "ai",
      content: "我已经基于你的描述草拟了一段 changelog，总结变更点与影响范围。需要我按模块拆分成 bullet list 吗？",
      status: "draft",
      at: new Date(now.getTime() + 500).toISOString(),
    }
    window.setTimeout(() => {
      setMessages((prev) => [...prev, aiDraft])
    }, 200)
  }

  const acceptDraft = (id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: "accepted" } : m)))
  }

  return (
    <div className="h-[calc(100vh-280px)] min-h-[640px] rounded-xl border border-border-soft bg-bg-card overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-soft bg-bg-panel/20">
        <Tabs defaultValue="changelog" className="w-full">
          <div className="flex items-center justify-between">
            <TabsList variant="line" className="p-0 h-8">
              <TabsTrigger value="changelog" className="text-xs">
                Changelog
              </TabsTrigger>
              <TabsTrigger value="ai" className="text-xs gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                AI
              </TabsTrigger>
            </TabsList>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-text-muted hover:text-text-primary">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <TabsContent value="changelog" className="m-0 p-0">
            <div className="grid grid-cols-[200px_1fr] gap-0 h-[calc(100vh-330px)] min-h-[590px]">
              <div className="border-r border-border-soft bg-bg-panel/10 overflow-y-auto custom-scrollbar">
                <div className="p-3 space-y-2">
                  {entries.length === 0 ? (
                    <div className="text-[11px] text-text-muted p-2">No changelogs yet</div>
                  ) : (
                    entries.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => setActiveEntryId(e.id)}
                        className={cn(
                          "w-full text-left rounded-lg border border-border-soft bg-bg-card px-3 py-2 hover:bg-bg-hover transition-colors",
                          activeEntryId === e.id && "border-accent-primary/30 ring-1 ring-accent-primary/15"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[11px] font-bold text-text-primary truncate">{e.dateLabel}</div>
                          {e.version && (
                            <Badge variant="outline" className="text-[9px] font-mono px-1.5 py-0">
                              {e.version}
                            </Badge>
                          )}
                        </div>
                        <div className="text-[10px] text-text-muted truncate mt-0.5">{e.title}</div>
                        {e.status && (
                          <div className="mt-1">
                            <Badge className="text-[9px] px-1.5 py-0 bg-success/10 text-success border border-success/20">
                              {e.status}
                            </Badge>
                          </div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-[11px] text-text-muted">
                      Describe what changed, and the AI will draft your changelog.
                    </div>
                  ) : (
                    messages.map((m) => (
                      <MessageBubble key={m.id} message={m} onAccept={() => acceptDraft(m.id)} />
                    ))
                  )}
                </div>

                <div className="border-t border-border-soft p-3 bg-bg-panel/10">
                  <div className="flex items-center gap-2">
                    <Input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Describe what changed..."
                      className="bg-bg-input border-border-soft"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          handleSend()
                        }
                      }}
                    />
                    <Button variant="ghost" size="icon" className="h-9 w-9 text-text-muted hover:text-text-primary">
                      <Mic className="h-4 w-4" />
                    </Button>
                    <Button
                      className="h-9 w-9 p-0 bg-accent-primary hover:bg-accent-primary-hover text-white"
                      onClick={handleSend}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="m-0 p-0">
            <div className="p-4 text-[11px] text-text-muted">
              AI suggestions will appear here.
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function MessageBubble({
  message,
  onAccept,
}: {
  message: Message
  onAccept: () => void
}) {
  const isAi = message.role === "ai"
  return (
    <div className={cn("flex gap-3", isAi ? "" : "flex-row-reverse")}>
      <div
        className={cn(
          "h-8 w-8 rounded-full flex items-center justify-center border border-border-soft",
          isAi ? "bg-accent-soft text-accent-primary" : "bg-bg-panel text-text-primary"
        )}
      >
        <span className="text-[10px] font-bold">{isAi ? "AI" : "You"}</span>
      </div>
      <div className={cn("max-w-[520px] w-full")}>
        <div
          className={cn(
            "rounded-lg border border-border-soft px-3 py-2 text-[11px] leading-relaxed",
            isAi ? "bg-accent-soft/30" : "bg-bg-card"
          )}
        >
          <div className="whitespace-pre-wrap text-text-primary">{message.content}</div>
          {isAi && message.status === "draft" && (
            <div className="mt-2 flex items-center justify-between">
              <Badge className="text-[9px] px-1.5 py-0 bg-accent-soft text-accent-primary border border-accent-primary/20">
                Draft
              </Badge>
              <Button size="small" className="h-7 px-3 bg-accent-primary hover:bg-accent-primary-hover text-white" onClick={onAccept}>
                Accept
              </Button>
            </div>
          )}
          {isAi && message.status === "accepted" && (
            <div className="mt-2">
              <Badge className="text-[9px] px-1.5 py-0 bg-success/10 text-success border border-success/20">
                Accepted
              </Badge>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
