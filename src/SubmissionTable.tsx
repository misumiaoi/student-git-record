import { useEffect, useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import type { Submission, SubmissionStatus } from "./data";

const coreRowModel = getCoreRowModel();
const sortedRowModel = getSortedRowModel();
const paginationRowModel = getPaginationRowModel();
const pageSize = 5;

const statusOrder: Record<SubmissionStatus, number> = {
  待确认: 0,
  已收到: 1,
  待交: 2,
  已发布: 3,
};

export function SubmissionTable({
  rows,
  selectedId,
  onSelect,
}: {
  rows: Submission[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo<ColumnDef<Submission>[]>(
    () => [
      { accessorKey: "student", header: "学生" },
      { accessorKey: "assignment", header: "作业" },
      {
        accessorKey: "status",
        header: "状态",
        sortingFn: (left, right) => statusOrder[left.original.status] - statusOrder[right.original.status],
      },
      { accessorKey: "date", header: "日期" },
      { accessorKey: "source", header: "来源" },
    ],
    [],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: coreRowModel,
    getSortedRowModel: sortedRowModel,
    getPaginationRowModel: paginationRowModel,
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize } },
  });

  const rowKey = rows.map((row) => row.id).join(",");

  useEffect(() => {
    const index = table.getSortedRowModel().rows.findIndex((row) => row.original.id === selectedId);
    const pageCount = Math.max(table.getPageCount(), 1);
    const pageIndex = index < 0 ? Math.min(table.getState().pagination.pageIndex, pageCount - 1) : Math.floor(index / pageSize);
    if (table.getState().pagination.pageIndex !== pageIndex) {
      table.setPageIndex(pageIndex);
    }
  }, [rowKey, selectedId, sorting]);

  return (
    <div className="table-wrap">
      <table>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th key={header.id} className={header.column.id === "assignment" ? "wrap" : "nowrap"}>
                  <button className="plain" type="button" onClick={header.column.getToggleSortingHandler()}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {header.column.getIsSorted() === "asc" ? " ↑" : header.column.getIsSorted() === "desc" ? " ↓" : ""}
                  </button>
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>没有符合筛选的提交</td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={row.original.id === selectedId ? "selected" : ""}
                onClick={() => onSelect(row.original.id)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={cell.column.id === "assignment" ? "wrap" : "nowrap"}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
      <div className="pager">
        <button type="button" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
          上一页
        </button>
        <span>
          {table.getState().pagination.pageIndex + 1} / {Math.max(table.getPageCount(), 1)}
        </span>
        <button type="button" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
          下一页
        </button>
      </div>
    </div>
  );
}
