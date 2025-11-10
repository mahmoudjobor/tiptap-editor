import React, { useState } from "react";
import "../TableGridSelector.css";

const MAX_ROWS = 8;
const MAX_COLS = 10;

export default function TableGridSelector({ onSelect, onClose }) {
  const [hovered, setHovered] = useState({ row: 0, col: 0 });

  return (
    <div className="table-grid-popup-container">
      <div className="table-grid-popup">
        {[...Array(MAX_ROWS)].map((_, row) => (
          <div key={row} className="table-grid-row">
            {[...Array(MAX_COLS)].map((_, col) => {
              const isActive = row <= hovered.row && col <= hovered.col;
              return (
                <div
                  key={col}
                  className={`table-grid-cell ${isActive ? "active" : ""}`}
                  onMouseEnter={() => setHovered({ row, col })}
                  onClick={() => {
                    onSelect({ rows: row + 1, cols: col + 1 });
                    onClose();
                  }}
                />
              );
            })}
          </div>
        ))}
        <div className="table-grid-info">
          {hovered.col + 1} × {hovered.row + 1}
        </div>
      </div>
    </div>
  );
}
