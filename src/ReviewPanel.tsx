import { useEffect, useRef, useState } from "react";
import { CSS } from "@dnd-kit/utilities";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import useEmblaCarousel from "embla-carousel-react";
import { useForm } from "react-hook-form";
import Markdown from "react-markdown";
import * as Dialog from "@radix-ui/react-dialog";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import type { Submission } from "./data";

const previewCode = "246810";

type ReviewValues = {
  draft: string;
  feedback: string;
  mistakes: string;
};

function SortablePage({ id }: { id: string }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className="photo compact"
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
    >
      {id}
    </div>
  );
}

export function ReviewPanel({
  record,
  onSave,
  onPublish,
  onReorder,
}: {
  record: Submission;
  onSave: (id: string, values: ReviewValues) => void;
  onPublish: (id: string, values: ReviewValues) => void;
  onReorder: (id: string, pages: string[]) => void;
}) {
  const [emblaRef] = useEmblaCarousel({ loop: false });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [code, setCode] = useState("");
  const otpRef = useRef<HTMLInputElement>(null);
  const sensors = useSensors(useSensor(PointerSensor));
  const form = useForm<ReviewValues>({
    defaultValues: {
      draft: record.draft,
      feedback: record.feedback,
      mistakes: record.mistakes.join("\n"),
    },
  });

  useEffect(() => {
    form.reset({
      draft: record.draft,
      feedback: record.feedback,
      mistakes: record.mistakes.join("\n"),
    });
    setCode("");
    setConfirmOpen(false);
  }, [form, record]);

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = record.pages.indexOf(String(active.id));
    const newIndex = record.pages.indexOf(String(over.id));
    onReorder(record.id, arrayMove(record.pages, oldIndex, newIndex));
  }

  const feedbackPreview = form.watch("feedback");

  return (
    <div className="review">
      <div className="section-head">
        <div>
          <p className="eyebrow">批改</p>
          <h2>
            {record.student} · {record.assignment}
          </h2>
        </div>
        <span className={`pill ${record.status}`}>{record.status}</span>
      </div>

      {record.pages.length > 0 ? (
        <div className="embla" ref={emblaRef}>
          <div className="embla-track">
            {record.pages.map((page) => (
              <div className="photo embla-slide" key={page}>
                {page}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="photo empty">这份提交还没有照片</div>
      )}

      {record.pages.length > 1 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={record.pages} strategy={verticalListSortingStrategy}>
            <div className="page-order">
              {record.pages.map((page) => (
                <SortablePage key={page} id={page} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <form
        className="review-form"
        onSubmit={form.handleSubmit((values) => {
          onSave(record.id, values);
          toast.success("草稿已保存");
        })}
      >
        <label className="field">
          <span>识别草稿</span>
          <textarea rows={4} {...form.register("draft")} />
        </label>
        <label className="field">
          <span>老师批改，支持 Markdown</span>
          <textarea rows={4} {...form.register("feedback", { required: record.status === "待确认" })} />
        </label>
        <label className="field">
          <span>错因，一行一条</span>
          <textarea rows={4} {...form.register("mistakes")} />
        </label>
        <div className="markdown preview-md">
          <Markdown>{feedbackPreview || "批改预览会显示在这里。"}</Markdown>
        </div>
        <div className="actions">
          <button type="submit">保存草稿</button>
          {record.status === "待确认" ? (
            <button className="primary" type="button" onClick={() => setConfirmOpen(true)}>
              确认发布
            </button>
          ) : (
            <p className="muted">当前状态是「{record.status}」。</p>
          )}
        </div>
      </form>

      <Dialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog">
            <Dialog.Title>确认发布</Dialog.Title>
            <Dialog.Description>
              发布后，这名学生才能看到批改和错题。预览确认码是 {previewCode}。
            </Dialog.Description>
            <OTPInput
              ref={otpRef}
              maxLength={6}
              value={code}
              onChange={setCode}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  document.getElementById("publish-confirm")?.click();
                }
              }}
              pattern={REGEXP_ONLY_DIGITS}
              containerClassName="otp"
              render={({ slots }) => (
                <div className="otp-row">
                  {slots.map((slot, index) => (
                    <div key={index} className={slot.isActive ? "otp-slot active" : "otp-slot"}>
                      {slot.char}
                    </div>
                  ))}
                </div>
              )}
            />
            <div className="actions">
              <Dialog.Close type="button">取消</Dialog.Close>
              <button
                id="publish-confirm"
                className="primary"
                type="button"
                onClick={() => {
                  if (code !== previewCode) {
                    setCode("");
                    otpRef.current?.focus();
                    toast.error("确认码不正确");
                    return;
                  }
                  const values = form.getValues();
                  if (!values.feedback.trim()) {
                    toast.error("发布前请先写批改");
                    return;
                  }
                  onPublish(record.id, values);
                  setConfirmOpen(false);
                  toast.success("已在预览中发布，学生现在可以看到结果");
                }}
              >
                发布
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
