import { useEffect, useMemo, useRef, useState } from "react";
import NumberFlow from "@number-flow/react";
import { DayPicker, type DateRange } from "react-day-picker";
import { zhCN } from "react-day-picker/locale";
import Select from "react-select";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { Drawer } from "vaul";
import { ReviewPanel } from "./ReviewPanel";
import { SubmissionTable } from "./SubmissionTable";
import type { Submission, SubmissionStatus } from "./data";
import "react-day-picker/style.css";

type Option = { value: string; label: string };

const statusOptions: Option[] = [
  { value: "待交", label: "待交" },
  { value: "已收到", label: "已收到" },
  { value: "待确认", label: "待确认" },
  { value: "已发布", label: "已发布" },
];

function inRange(date: string, range: DateRange | undefined) {
  if (!range?.from) return true;
  const value = new Date(`${date}T00:00:00`);
  const from = new Date(range.from);
  from.setHours(0, 0, 0, 0);
  const to = new Date(range.to ?? range.from);
  to.setHours(23, 59, 59, 999);
  return value >= from && value <= to;
}

export function TeamView({
  records,
  selectedId,
  revealKey,
  onSelect,
  onSave,
  onPublish,
  onReorder,
}: {
  records: Submission[];
  selectedId: string;
  revealKey: number;
  onSelect: (id: string) => void;
  onSave: (id: string, values: { draft: string; feedback: string; mistakes: string }) => void;
  onPublish: (id: string, values: { draft: string; feedback: string; mistakes: string }) => void;
  onReorder: (id: string, pages: string[]) => void;
}) {
  const [range, setRange] = useState<DateRange | undefined>();
  const [status, setStatus] = useState<Option | null>(null);
  const [student, setStudent] = useState<Option | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const revealing = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const studentOptions = useMemo<Option[]>(() => {
    const names = [...new Set(records.map((item) => item.student))];
    return names.map((name) => ({ value: name, label: name }));
  }, [records]);

  const filtered = useMemo(
    () =>
      records.filter((item) => {
        if (status && item.status !== status.value) return false;
        if (student && item.student !== student.value) return false;
        return inRange(item.date, range);
      }),
    [range, records, status, student],
  );

  useEffect(() => {
    revealing.current = true;
    setRange(undefined);
    setStatus(null);
    setStudent(null);
  }, [revealKey]);

  useEffect(() => {
    if (revealing.current) {
      revealing.current = false;
      return;
    }
    if (filtered.length === 0) return;
    if (!filtered.some((item) => item.id === selectedId)) {
      onSelect(filtered[0].id);
    }
  }, [filtered, onSelect, selectedId]);

  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0];
  const counts = (["待交", "已收到", "待确认", "已发布"] as SubmissionStatus[]).map((label) => ({
    label,
    value: records.filter((item) => item.status === label).length,
  }));

  function selectRow(id: string) {
    onSelect(id);
    if (narrow) setDrawerOpen(true);
  }

  const filters = (
    <div className="filters">
      <DayPicker mode="range" selected={range} onSelect={setRange} locale={zhCN} />
      <button type="button" onClick={() => setRange(undefined)}>
        清除日期
      </button>
      <label className="field">
        <span>学生</span>
        <Select options={studentOptions} value={student} onChange={setStudent} isClearable classNamePrefix="select" placeholder="全部学生" />
      </label>
      <label className="field">
        <span>状态</span>
        <Select options={statusOptions} value={status} onChange={setStatus} isClearable classNamePrefix="select" placeholder="全部状态" />
      </label>
    </div>
  );

  const review = selected ? (
    <ReviewPanel record={selected} onSave={onSave} onPublish={onPublish} onReorder={onReorder} />
  ) : (
    <p className="muted">当前筛选没有提交。可以清除日期、学生或状态后再看。</p>
  );

  return (
    <div className="team">
      <div className="stats">
        {counts.map((item) => (
          <div className="stat" key={item.label}>
            <span>{item.label}</span>
            <strong>
              <NumberFlow value={item.value} />
            </strong>
          </div>
        ))}
      </div>
      <div className="panel chart-panel">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={counts}>
            <CartesianGrid stroke="#ececec" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} domain={[0, "dataMax"]} />
            <Tooltip />
            <Bar dataKey="value" fill="#1d1d1f" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <section className="panel">{filters}</section>

      {narrow ? (
        <div className="stack">
          <section className="panel">
            <SubmissionTable rows={filtered} selectedId={selectedId} onSelect={selectRow} />
          </section>
          <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Drawer.Portal>
              <Drawer.Overlay className="dialog-overlay" />
              <Drawer.Content className="drawer">
                <Drawer.Handle />
                <Drawer.Title className="sr-only">批改详情</Drawer.Title>
                {review}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </div>
      ) : (
        <PanelGroup direction="horizontal" className="panels">
          <Panel defaultSize={52} minSize={36}>
            <section className="panel fill">
              <SubmissionTable rows={filtered} selectedId={selectedId} onSelect={selectRow} />
            </section>
          </Panel>
          <PanelResizeHandle className="resize-handle" />
          <Panel defaultSize={48} minSize={32}>
            <section className="panel fill scroll">{review}</section>
          </Panel>
        </PanelGroup>
      )}
    </div>
  );
}
