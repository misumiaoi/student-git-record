import { useEffect, useMemo, useState } from "react";
import { Command } from "cmdk";
import useEmblaCarousel from "embla-carousel-react";
import NumberFlow from "@number-flow/react";
import { useDropzone } from "react-dropzone";
import { DayPicker } from "react-day-picker";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
  useHover,
  useInteractions,
} from "@floating-ui/react";
import { Toaster, toast } from "sonner";
import { submissions, type Submission } from "./data";
import "react-day-picker/style.css";

type View = "student" | "team";

const coreRowModel = getCoreRowModel();
const sortedRowModel = getSortedRowModel();

function Hint({
  label,
  children,
  onClick,
}: {
  label: string;
  children: string;
  onClick?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    middleware: [offset(6), flip(), shift()],
    whileElementsMounted: autoUpdate,
  });
  const hover = useHover(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([hover]);
  return (
    <>
      <button ref={refs.setReference} type="button" {...getReferenceProps()} onClick={onClick}>
        {children}
      </button>
      {open && (
        <FloatingPortal>
          <div className="tooltip" ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()}>
            {label}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

function SortablePage({ id }: { id: string }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className="photo"
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
    >
      {id}
    </div>
  );
}

export function App() {
  const [view, setView] = useState<View>("student");
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("s2");
  const [day, setDay] = useState<Date | undefined>();
  const [pages, setPages] = useState(submissions[0].pages);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [emblaRef] = useEmblaCarousel({ loop: false });
  const sensors = useSensors(useSensor(PointerSensor));
  const markedDays = useMemo(
    () => submissions.map((item) => new Date(`${item.date}T00:00:00`)),
    [],
  );
  const selected = submissions.find((item) => item.id === selectedId) ?? submissions[0];

  useEffect(() => {
    setPages(selected.pages);
  }, [selected]);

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

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    onDrop: (files) => {
      toast.success(`已收到 ${files.length} 张示例照片`);
    },
  });

  const columns = useMemo<ColumnDef<Submission>[]>(
    () => [
      { accessorKey: "student", header: "学生" },
      { accessorKey: "assignment", header: "作业" },
      { accessorKey: "status", header: "状态" },
      { accessorKey: "date", header: "日期" },
      { accessorKey: "source", header: "来源" },
    ],
    [],
  );

  const filtered = useMemo(() => submissions.filter((item) => {
    if (!day) return true;
    const month = String(day.getMonth() + 1).padStart(2, "0");
    const date = String(day.getDate()).padStart(2, "0");
    return item.date === `${day.getFullYear()}-${month}-${date}`;
  }), [day]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: coreRowModel,
    getSortedRowModel: sortedRowModel,
  });

  const counts = {
    待交: submissions.filter((item) => item.status === "待交").length,
    已收到: submissions.filter((item) => item.status === "已收到").length,
    待确认: submissions.filter((item) => item.status === "待确认").length,
    已发布: submissions.filter((item) => item.status === "已发布").length,
  };

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setPages((current) => {
      const oldIndex = current.indexOf(String(active.id));
      const newIndex = current.indexOf(String(over.id));
      return arrayMove(current, oldIndex, newIndex);
    });
  }

  const studentRecord = submissions.find((item) => item.id === "s1");

  return (
    <div className="page">
      <Toaster position="bottom-right" />
      <div className="banner">预览页。作业名称来自 Classroom 文件夹。学生账号和作业照片没有放进这个公开预览。识别结果还待老师确认。</div>
      <header className="top">
        <div>
          <h1>Aoi's English Class</h1>
          <div>错题收集预览</div>
        </div>
        <div className="tabs">
          <button className={view === "student" ? "active" : ""} type="button" onClick={() => setView("student")}>
            学生页
          </button>
          <button className={view === "team" ? "active" : ""} type="button" onClick={() => setView("team")}>
            团队工作台
          </button>
          <Hint label="按 Ctrl+K 或 Command+K 打开" onClick={() => setCommandOpen(true)}>
            搜索
          </Hint>
        </div>
      </header>

      {view === "student" ? (
        <section className="panel">
          <h2>{studentRecord?.student} · {studentRecord?.assignment}</h2>
          <div className="stats">
            <div className="stat"><span>待确认错题</span><strong><NumberFlow value={studentRecord?.mistakes.length ?? 0} /></strong></div>
            <div className="stat"><span>待确认提交</span><strong><NumberFlow value={submissions.filter((item) => item.status === "待确认").length} /></strong></div>
          </div>
          <div className="drop" {...getRootProps()}>
            <input {...getInputProps()} />
            {isDragActive ? "放下照片即可" : "把作业照片拖到这里，或点击选择"}
          </div>
          <div className="embla" ref={emblaRef}>
            <div className="embla-track">
              {(studentRecord?.pages ?? []).map((page) => (
                <div className="photo embla-slide" key={page}>{page}</div>
              ))}
            </div>
          </div>
          <p>{studentRecord?.draft}</p>
          <ul>
            {studentRecord?.mistakes.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      ) : (
        <>
          <div className="stats">
            {Object.entries(counts).map(([label, value]) => (
              <div className="stat" key={label}>
                <span>{label}</span>
                <strong><NumberFlow value={value} /></strong>
              </div>
            ))}
          </div>
          <div className="row" style={{ alignItems: "start" }}>
            <div className="panel">
              <DayPicker
                mode="single"
                selected={day}
                onSelect={setDay}
                modifiers={{ marked: markedDays }}
                modifiersClassNames={{ marked: "marked" }}
              />
              <button type="button" onClick={() => setDay(undefined)}>清除日期</button>
            </div>
            <div className="panel" style={{ flex: 1, minWidth: 280 }}>
              <table>
                <thead>
                  {table.getHeaderGroups().map((group) => (
                    <tr key={group.id}>
                      {group.headers.map((header) => (
                        <th key={header.id}>
                          <button className="plain" type="button" onClick={header.column.getToggleSortingHandler()}>
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </button>
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className={row.original.id === selectedId ? "selected" : ""} onClick={() => setSelectedId(row.original.id)}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <section className="panel" style={{ marginTop: 12 }}>
            <h2>{selected.student} · {selected.assignment}</h2>
            <p>识别草稿：{selected.draft || "还没有草稿"}</p>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={pages} strategy={verticalListSortingStrategy}>
                <div style={{ display: "grid", gap: 8 }}>
                  {pages.map((page) => <SortablePage key={page} id={page} />)}
                </div>
              </SortableContext>
            </DndContext>
            {selected.status === "待确认" ? (
              <button
                className="primary"
                type="button"
                onClick={() => toast.success("预览里只演示确认动作，不会发布真实批改")}
              >
                确认发布
              </button>
            ) : (
              <p>这份提交当前是「{selected.status}」，不用再确认。</p>
            )}
          </section>
        </>
      )}

      <Command.Dialog open={commandOpen} onOpenChange={setCommandOpen} label="搜索" className="command">
        <Command.Input placeholder="搜索学生、作业或提交" />
        <Command.List>
          <Command.Empty>没有结果</Command.Empty>
          {submissions.map((item) => (
            <Command.Item
              key={item.id}
              value={`${item.student} ${item.assignment} ${item.status}`}
              onSelect={() => {
                setSelectedId(item.id);
                setView("team");
                setCommandOpen(false);
              }}
            >
              {item.student} · {item.assignment} · {item.status}
            </Command.Item>
          ))}
        </Command.List>
      </Command.Dialog>
    </div>
  );
}
