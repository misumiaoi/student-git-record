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
    student: "提交 1",
    assignment: "专四语法与词汇 -- 模拟试题 1 ~ 3 语法部分",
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
    assignment: "专四语法与词汇 -- 模拟试题 1 ~ 3 语法部分",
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
    assignment: "专四语法与词汇～语法部分专项练习 1&2",
    status: "待确认",
    date: "2026-12-17",
    source: "Classroom",
    pages: ["Model Test 2 第 1 题"],
    draft: "Model Test 2 第 1 题作答正确。同一次提交里的 Model Test 1 照片没有对应答案页，未计入对错。",
    feedback: "",
    mistakes: [],
  },
];
