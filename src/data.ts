export type SubmissionStatus = "待交" | "已收到" | "待确认" | "已发布";

export type Submission = {
  id: string;
  student: string;
  assignment: string;
  status: SubmissionStatus;
  date: string;
  source: "学生页" | "Classroom" | "团队补传";
  pages: string[];
  draft: string;
  feedback: string;
  mistakes: string[];
};

export const submissions: Submission[] = [
  {
    id: "s1",
    student: "示例学生 A",
    assignment: "专四语法练习 1",
    status: "已发布",
    date: "2026-12-16",
    source: "Classroom",
    pages: ["第 1 页", "第 2 页"],
    draft: "第 3 题时态判断可能有误。",
    feedback: "第 3 题先看时间状语，再决定时态。",
    mistakes: ["第 3 题：时态"],
  },
  {
    id: "s2",
    student: "示例学生 B",
    assignment: "专四语法练习 1",
    status: "待确认",
    date: "2026-12-17",
    source: "学生页",
    pages: ["第 1 页"],
    draft: "第 5 题介词搭配可能有误。",
    feedback: "",
    mistakes: [],
  },
  {
    id: "s3",
    student: "示例学生 A",
    assignment: "专四词汇练习 2",
    status: "已收到",
    date: "2026-12-18",
    source: "学生页",
    pages: ["第 1 页", "第 2 页", "第 3 页"],
    draft: "",
    feedback: "",
    mistakes: [],
  },
  {
    id: "s4",
    student: "示例学生 C",
    assignment: "专四词汇练习 2",
    status: "待交",
    date: "2026-12-18",
    source: "Classroom",
    pages: [],
    draft: "",
    feedback: "",
    mistakes: [],
  },
];
