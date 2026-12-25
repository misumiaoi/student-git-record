import { useEffect, useMemo, useState } from "react";
import { Command } from "cmdk";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Tabs from "@radix-ui/react-tabs";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import { Toaster, toast } from "sonner";
import { Hint } from "./Hint";
import { StudentView } from "./StudentView";
import { TeamView } from "./TeamView";
import { submissions, type Submission } from "./data";

type View = "student" | "team";

function splitMistakes(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function App() {
  const [view, setView] = useState<View>("student");
  const [commandOpen, setCommandOpen] = useState(false);
  const [records, setRecords] = useState(submissions);
  const [selectedId, setSelectedId] = useState("s1");
  const [revealKey, setRevealKey] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pending = useMemo(() => records.filter((item) => item.status === "待确认").length, [records]);

  function updateRecord(id: string, patch: Partial<Submission>) {
    setRecords((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  return (
    <div className="page">
      <Toaster position="bottom-right" richColors closeButton />
      <header className="topbar">
        <div>
          <p className="eyebrow">Aoi's English Class</p>
          <h1>错题收集</h1>
        </div>
        <div className="top-actions">
          <Hint label="待老师确认的提交">
            <span className="pending">{pending} 份待确认</span>
          </Hint>
          <Hint label="按 Ctrl+K 或 Command+K 打开">
            <button type="button" onClick={() => setCommandOpen(true)}>
              搜索
            </button>
          </Hint>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="menu-trigger">更多</DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="menu" sideOffset={8} align="end">
                <DropdownMenu.Item className="menu-item" onSelect={() => setView("student")}>
                  打开学生页
                </DropdownMenu.Item>
                <DropdownMenu.Item className="menu-item" onSelect={() => setView("team")}>
                  打开团队工作台
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="menu-item"
                  onSelect={() => {
                    setRecords(submissions);
                    setSelectedId("s1");
                    toast.success("预览数据已恢复");
                  }}
                >
                  恢复示例数据
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>

      <p className="banner">预览页只用示例数据。作业名称来自 Classroom 文件夹。学生账号和作业照片没有放进这个公开预览。</p>

      <Tabs.Root value={view} onValueChange={(value) => setView(value as View)}>
        <Tabs.List className="tabs" aria-label="页面">
          <Tabs.Trigger className="tab" value="student">
            学生页
          </Tabs.Trigger>
          <Tabs.Trigger className="tab" value="team">
            团队工作台
          </Tabs.Trigger>
        </Tabs.List>
        <ScrollArea.Root className="scroll-root">
          <ScrollArea.Viewport className="scroll-viewport">
            <Tabs.Content value="student">
              <StudentView
                records={records}
                onUpload={(assignment, pages) => {
                  setRecords((current) =>
                    current.map((item) =>
                      item.student === "提交 1" && item.assignment === assignment
                        ? { ...item, pages: [...item.pages, ...pages], status: item.status === "待交" ? "已收到" : item.status, source: "学生页" }
                        : item,
                    ),
                  );
                }}
              />
            </Tabs.Content>
            <Tabs.Content value="team">
              <TeamView
                records={records}
                selectedId={selectedId}
                revealKey={revealKey}
                onSelect={setSelectedId}
                onSave={(id, values) =>
                  updateRecord(id, {
                    draft: values.draft,
                    feedback: values.feedback,
                    mistakes: splitMistakes(values.mistakes),
                  })
                }
                onPublish={(id, values) =>
                  updateRecord(id, {
                    draft: values.draft,
                    feedback: values.feedback,
                    mistakes: splitMistakes(values.mistakes),
                    status: "已发布",
                  })
                }
                onReorder={(id, pages) => updateRecord(id, { pages })}
              />
            </Tabs.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar className="scrollbar" orientation="vertical">
            <ScrollArea.Thumb className="thumb" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
      </Tabs.Root>

      <Command.Dialog open={commandOpen} onOpenChange={setCommandOpen} label="搜索" className="command">
        <Command.Input placeholder="搜索学生、作业或提交" />
        <Command.List>
          <Command.Empty>没有结果</Command.Empty>
          {records.map((item) => (
            <Command.Item
              key={item.id}
              value={`${item.student} ${item.assignment} ${item.status} ${item.date}`}
              onSelect={() => {
                setSelectedId(item.id);
                setRevealKey((value) => value + 1);
                setView("team");
                setCommandOpen(false);
              }}
            >
              {item.student} · {item.assignment} · {item.status} · {item.date}
            </Command.Item>
          ))}
        </Command.List>
      </Command.Dialog>
    </div>
  );
}
