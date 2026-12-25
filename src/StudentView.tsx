import { useMemo, useState } from "react";
import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import NumberFlow from "@number-flow/react";
import { useDropzone } from "react-dropzone";
import Markdown from "react-markdown";
import Select from "react-select";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination } from "swiper/modules";
import { toast } from "sonner";
import { assignments, previewStudent, type Submission } from "./data";
import "swiper/css";
import "swiper/css/pagination";

type Option = { value: string; label: string };

export function StudentView({
  records,
  onUpload,
}: {
  records: Submission[];
  onUpload: (assignment: string, pages: string[]) => void;
}) {
  const mine = records.filter((item) => item.student === previewStudent);
  const options = useMemo<Option[]>(
    () => assignments.map((assignment) => ({ value: assignment, label: assignment })),
    [],
  );
  const [assignment, setAssignment] = useState<Option>(options[0]);
  const current = mine.find((item) => item.assignment === assignment.value);
  const publishedMistakes = mine.filter((item) => item.status === "已发布").flatMap((item) =>
    item.mistakes.map((mistake) => ({ id: `${item.id}-${mistake}`, assignment: item.assignment, mistake })),
  );

  const counts = {
    待交: mine.filter((item) => item.status === "待交").length,
    已收到: mine.filter((item) => item.status === "已收到").length,
    待确认: mine.filter((item) => item.status === "待确认").length,
    已发布: mine.filter((item) => item.status === "已发布").length,
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    onDrop: (files) => {
      onUpload(
        assignment.value,
        files.map((file) => file.name),
      );
      toast.success(`已收到 ${files.length} 张示例照片`);
    },
  });

  return (
    <div className="student-layout">
      <section className="panel">
        <div className="section-head">
          <div>
            <p className="eyebrow">学生页</p>
            <h2>{previewStudent}</h2>
          </div>
          <p className="muted">只显示自己的作业。老师确认前，不展示识别草稿。</p>
        </div>
        <div className="stats">
          {Object.entries(counts).map(([label, value]) => (
            <div className="stat" key={label}>
              <span>{label}</span>
              <strong>
                <NumberFlow value={value} />
              </strong>
            </div>
          ))}
        </div>
        <label className="field">
          <span>当前作业</span>
          <Select
            options={options}
            value={assignment}
            onChange={(next) => {
              if (next) setAssignment(next);
            }}
            classNamePrefix="select"
            isSearchable
          />
        </label>
        <div className={`drop ${isDragActive ? "active" : ""}`} {...getRootProps()}>
          <input {...getInputProps()} />
          <strong>{isDragActive ? "放下照片即可" : "把作业照片拖到这里，或点击选择"}</strong>
          <span>预览只记录文件名，不会上传真实作业。</span>
        </div>
        <p className="status-line">
          当前状态：<b>{current?.status ?? "待交"}</b>
          {current?.source ? ` · ${current.source}` : ""}
        </p>
        {(current?.pages.length ?? 0) > 0 ? (
          <Swiper modules={[Pagination]} pagination={{ clickable: true }} spaceBetween={12} slidesPerView={1}>
            {current?.pages.map((page) => (
              <SwiperSlide key={page}>
                <div className="photo">{page}</div>
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className="photo empty">还没有照片</div>
        )}
        {current?.status === "已发布" ? (
          <div className="markdown">
            <h3>老师批改</h3>
            <Markdown>{current.feedback || "老师已发布，但还没有写下批改。"}</Markdown>
          </div>
        ) : (
          <p className="muted">批改会在老师确认发布后出现在这里。</p>
        )}
      </section>

      <section className="panel">
        <Disclosure defaultOpen>
          <DisclosureButton className="disclosure">我的错题</DisclosureButton>
          <DisclosurePanel>
            {publishedMistakes.length === 0 ? (
              <p className="muted">还没有已发布的错题。</p>
            ) : (
              <ul className="mistake-list">
                {publishedMistakes.map((item) => (
                  <li key={item.id}>
                    <span>{item.mistake}</span>
                    <small>{item.assignment}</small>
                  </li>
                ))}
              </ul>
            )}
          </DisclosurePanel>
        </Disclosure>
      </section>
    </div>
  );
}
