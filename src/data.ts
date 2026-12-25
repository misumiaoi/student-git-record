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

export const previewStudent = "提交 1";

export const assignments = [
  "专四语法与词汇 -- 模拟试题 1 ~ 3 语法部分",
  "专四语法与词汇～语法部分专项练习 1&2",
  "词汇听写 12",
];

export const submissions: Submission[] = [
  {
    id: "s1",
    student: "提交 1",
    assignment: assignments[0],
    status: "待确认",
    date: "2026-12-16",
    source: "Classroom",
    pages: ["主谓一致练习页", "代词练习页"],
    draft: "主谓一致页 7/8，第 4 题主谓一致有误。代词页 8/12，第 1、4、6、7 题有误。",
    feedback: "",
    mistakes: [
      "主谓一致页第 4 题：主谓一致",
      "代词页第 1 题：人称代词",
      "代词页第 4 题：物主代词",
      "代词页第 6 题：不定代词",
      "代词页第 7 题：不定代词",
    ],
  },
  {
    id: "s2",
    student: "提交 2",
    assignment: assignments[0],
    status: "待确认",
    date: "2026-12-16",
    source: "Classroom",
    pages: ["句子成分页"],
    draft: "句子成分页 7/8，第 6 题句子成分有误。",
    feedback: "",
    mistakes: ["句子成分页第 6 题：句子成分"],
  },
  {
    id: "s3",
    student: "提交 3",
    assignment: assignments[1],
    status: "待确认",
    date: "2026-12-17",
    source: "Classroom",
    pages: ["Model Test 2 第 1 题"],
    draft: "Model Test 2 第 1 题作答正确。同一次提交里的 Model Test 1 照片没有对应答案页，未计入对错。",
    feedback: "",
    mistakes: [],
  },
  {
    id: "s4",
    student: "提交 1",
    assignment: assignments[1],
    status: "已发布",
    date: "2026-12-12",
    source: "学生页",
    pages: ["专项练习第 1 页", "专项练习第 2 页"],
    draft: "第 3 题介词搭配有误。",
    feedback: "这次大部分题目是对的。\n\n- 第 3 题再看介词搭配\n- 其余题目保持现在的写法",
    mistakes: ["专项练习第 3 题：介词搭配"],
  },
  {
    id: "s5",
    student: "提交 4",
    assignment: assignments[0],
    status: "已收到",
    date: "2026-12-18",
    source: "学生页",
    pages: ["模拟试题照片"],
    draft: "",
    feedback: "",
    mistakes: [],
  },
  {
    id: "s6",
    student: "提交 5",
    assignment: assignments[2],
    status: "待交",
    date: "2026-12-19",
    source: "Classroom",
    pages: [],
    draft: "",
    feedback: "",
    mistakes: [],
  },
  {
    id: "s7",
    student: "提交 2",
    assignment: assignments[2],
    status: "已发布",
    date: "2026-12-15",
    source: "团队补传",
    pages: ["听写页"],
    draft: "第 8 词拼写有误。",
    feedback: "听写整体清楚。第 8 个词注意双写辅音。",
    mistakes: ["听写第 8 词：拼写"],
  },
  {
    id: "s8",
    student: "提交 1",
    assignment: assignments[2],
    status: "待交",
    date: "2026-12-19",
    source: "Classroom",
    pages: [],
    draft: "",
    feedback: "",
    mistakes: [],
  },
];
