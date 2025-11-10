# New Table with Caption Button Implementation

## Overview

A new button has been added to the TipTap editor toolbar that inserts tables with integrated captions using a custom-built npm package extension.

## What Was Created

### 1. New NPM Package: `tiptap-table-with-caption`

- **Location**: `/root/mtp/client/src/member/tiptap/extensions/table-with-caption/`
- **Type**: Local npm package (installed via `file:` protocol)
- **Purpose**: Provides a custom TipTap extension for tables with built-in caption support

### 2. Package Structure

```
table-with-caption/
├── package.json          # Package metadata and dependencies
├── index.js             # Main export file
├── TableWithCaption.js  # Extension implementation
└── README.md            # Package documentation
```

### 3. Extensions Included

The package exports 7 node types:

- `TableWithCaption` - Main wrapper node
- `Caption` - Caption text node (editable)
- `TableContent` - Table structure wrapper
- `TableRowGroup` - Row group (tbody)
- `TableRow` - Table row
- `TableCell` - Regular table cell
- `TableHeaderCell` - Header table cell

## How It Works

### Installation

The package is installed as a local dependency:

```json
"tiptap-table-with-caption": "file:./src/member/tiptap/extensions/table-with-caption"
```

### Integration in Editor

1. **Import** (line ~30-43 in tiptap-editor.tsx):

```javascript
import {
  TableWithCaption,
  Caption,
  TableContent,
  TableRowGroup,
  TableRow as CustomTableRow,
  TableCell as CustomTableCell,
  TableHeaderCell as CustomTableHeaderCell,
} from "tiptap-table-with-caption";
```

2. **Extensions Array** (line ~3820-3827):
   All 7 extensions are added to the editor's extension list.

3. **Insert Function** (line ~7368-7430):

```javascript
const insertNewTableWithCaption = useCallback(() => {
  setNewTableCaptionDialogOpen(true);
}, []);

const handleNewTableCaptionInsert = useCallback(() => {
  editor?.chain().focus().insertTableWithCaption({
    rows: 3,
    cols: 4,
    withHeaderRow: true,
    caption: newTableCaptionText,
    tableId: tempId,
  }).run();
  // ... storage and renumbering logic
}, [...]);
```

4. **UI Button** (line ~9407-9426):
   Green-highlighted button next to the existing table button.

5. **Dialog** (line ~10505-10546):
   Custom dialog for entering caption before table insertion.

## Key Features

### Separate Extension

- **Completely independent** from the standard `@tiptap/extension-table`
- Both table systems can coexist in the same editor
- Different node types: `table` vs `tableWithCaption`

### Integrated Caption

- Caption is part of the table node structure
- Always rendered with the table
- Cannot be accidentally deleted without deleting the table
- Editable inline

### Customizable

- Default: 3 rows × 4 columns
- Header row included by default
- Caption text can be specified or left blank
- Pre-styled but overridable via CSS

### Visual Distinction

- Button has green background highlight
- Dialog title clearly states "New Extension"
- Uses different icon color (green) to distinguish from regular table

## Usage

### For Users

1. Click the green-highlighted table button (second table icon)
2. Enter a caption in the dialog
3. Press "Insert Table with Caption"
4. Table appears with caption above it
5. Caption is editable by clicking on it

### For Developers

#### Insert Table Programmatically

```javascript
editor
  .chain()
  .focus()
  .insertTableWithCaption({
    rows: 5,
    cols: 3,
    withHeaderRow: true,
    caption: "My Table Caption",
    tableId: "unique-id",
  })
  .run();
```

#### Check if Active

```javascript
editor.isActive("tableWithCaption");
```

#### Customize Styling

Target these CSS classes:

- `.table-with-caption-wrapper` - Outer container
- `.table-caption` - Caption element
- `.custom-table-with-caption` - Table element

## Differences from Standard Table

| Feature      | Standard Table          | Table with Caption        |
| ------------ | ----------------------- | ------------------------- |
| Extension    | @tiptap/extension-table | tiptap-table-with-caption |
| Node Type    | `table`                 | `tableWithCaption`        |
| Caption      | Separate/manual         | Integrated/automatic      |
| Structure    | Simple table            | Wrapper → Caption → Table |
| Button Color | Default                 | Green highlight           |
| Package Type | npm registry            | Local file                |

## File Modifications

1. **package.json** - Added local dependency
2. **tiptap-editor.tsx** - Added:
   - Import statements
   - Extension configurations
   - Insert functions
   - Button UI
   - Dialog UI
   - State variables

## Testing

To test the implementation:

1. Open the editor
2. Look for the green-highlighted table button (second table icon)
3. Click it and enter a caption
4. Verify the table is inserted with the caption displayed above it
5. Verify you can edit the caption by clicking on it
6. Verify the table works alongside regular tables

## Future Enhancements

Potential improvements:

- Add table editing controls (add/delete rows/columns)
- Support caption positioning (top/bottom)
- Add table resizing
- Support merged cells
- Add table templates
- Export caption to DOCX properly

## Troubleshooting

### If button doesn't appear:

1. Check browser console for import errors
2. Verify npm install completed successfully
3. Check that all 7 extensions are in the extensions array

### If table doesn't insert:

1. Check console for `insertTableWithCaption` errors
2. Verify editor is not read-only
3. Check that all node types are properly defined

### If caption doesn't show:

1. Check CSS is not hiding `.table-caption`
2. Verify Caption extension is loaded
3. Check browser inspector for proper DOM structure

## Support

For issues or questions about this implementation, check:

- Extension README: `/root/mtp/client/src/member/tiptap/extensions/table-with-caption/README.md`
- TipTap documentation: https://tiptap.dev
- ProseMirror documentation: https://prosemirror.net
