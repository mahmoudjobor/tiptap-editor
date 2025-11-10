import React from "react";
import { Button, ButtonGroup } from "@mui/material";
import {
  TableChart,
  Add,
  Remove,
  MergeType,
  CallSplit,
  KeyboardArrowUp,
  KeyboardArrowDown,
} from "@mui/icons-material";

const TableControls = ({ editor }) => {
  if (!editor) return null;

  const tableOptions = [
    {
      label: "Insert Table",
      icon: <TableChart fontSize="small" />,
      onClick: () => {
        editor
          .chain()
          .focus()
          .insertTable({
            rows: 3,
            cols: 8,
            withHeaderRow: true,
            cellMinWidth: 100,
            cellMinHeight: 30,
          })
          .run()
          .then(() => {
            const table = editor.view.dom.querySelector("table");
            if (table) {
              const colCount = 8;
              const width = `${100 / colCount}%`; // ← 12.5%
              table.style.width = "100%";
              table.style.tableLayout = "fixed";

              const cells = table.querySelectorAll("td, th");
              cells.forEach((cell) => {
                cell.style.width = width;
                cell.style.minWidth = "auto";
              });
            }
          });
      },
    },

    {
      label: "Add Column Before",
      icon: <Add fontSize="small" />,
      onClick: () => editor.chain().focus().addColumnBefore().run(),
      disabled: !editor.can().addColumnBefore(),
    },
    {
      label: "Add Column After",
      icon: <Add fontSize="small" />,
      onClick: () => editor.chain().focus().addColumnAfter().run(),
      disabled: !editor.can().addColumnAfter(),
    },
    {
      label: "Delete Column",
      icon: <Remove fontSize="small" />,
      onClick: () => editor.chain().focus().deleteColumn().run(),
      disabled: !editor.can().deleteColumn(),
    },
    {
      label: "Add Row Above",
      icon: <KeyboardArrowUp fontSize="small" />,
      onClick: () => editor.chain().focus().addRowBefore().run(),
      disabled: !editor.can().addRowBefore(),
    },
    {
      label: "Add Row Below",
      icon: <KeyboardArrowDown fontSize="small" />,
      onClick: () => editor.chain().focus().addRowAfter().run(),
      disabled: !editor.can().addRowAfter(),
    },
    {
      label: "Delete Row",
      icon: <Remove fontSize="small" />,
      onClick: () => editor.chain().focus().deleteRow().run(),
      disabled: !editor.can().deleteRow(),
    },
    {
      label: "Merge Cells",
      icon: <MergeType fontSize="small" />,
      onClick: () => editor.chain().focus().mergeCells().run(),
      disabled: !editor.can().mergeCells(),
    },
    {
      label: "Split Cell",
      icon: <CallSplit fontSize="small" />,
      onClick: () => editor.chain().focus().splitCell().run(),
      disabled: !editor.can().splitCell(),
    },
    {
      label: "Delete Table",
      icon: <Remove fontSize="small" />,
      onClick: () => editor.chain().focus().deleteTable().run(),
      disabled: !editor.can().deleteTable(),
    },
  ];

  return (
    <div className="table-controls">
      <ButtonGroup variant="outlined" size="small" sx={{ flexWrap: "wrap" }}>
        {tableOptions.map((option, index) => (
          <Button
            key={index}
            onClick={option.onClick}
            disabled={option.disabled}
            startIcon={option.icon}
            size="small"
            sx={{ textTransform: "none" }}
          >
            {option.label}
          </Button>
        ))}
      </ButtonGroup>
    </div>
  );
};

export default TableControls;
