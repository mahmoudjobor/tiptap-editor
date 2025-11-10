# Caption Management Fixes Summary

## Issues Fixed

### 1. Captions Disappearing from Sidebar When Empty
**Problem**: When users cleared captions or left them empty, figures/tables would disappear from the left sidebar.

**Root Cause**: The blur handlers in `tiptap-editor.tsx` were deleting figures/tables from the database when their captions were empty.

**Solution**: Modified blur handlers to save empty captions instead of deleting items:
- **Lines 2700-2750**: Figure blur handler now saves figures with empty titles instead of deleting them
- **Lines 1895-1930**: Table blur handler applies the same logic for tables

**Code Changes**:
```typescript
// OLD (WRONG):
if (title.trim()) {
  onSaveFigure(sectionId, figureToUpdate);
} else {
  onDeleteFigure(sectionId, figureId);
}

// NEW (CORRECT):
// Always save, even with empty caption - keeps figure visible in sidebar
onSaveFigure(sectionId, figureToUpdate);
console.log("✅ Saving figure caption (even if empty):", title);
```

### 2. New Images Getting Wrong Figure Numbers and Captions
**Problem**: When inserting a new image above existing images:
- New image became Figure 3 instead of Figure 1
- New image got Figure 2's caption instead of starting with empty caption
- Existing figures got wrong captions

**Root Cause**: Renumbering logic was matching figures by ID instead of by image source, causing wrong caption assignments during reordering.

**Solution**: Implemented src-based matching for figures and content-based matching for tables:

**Figure Renumbering (Lines 4190-4250)**:
```typescript
// OLD (WRONG):
const matchingFigure = globalFigures.find(fig => String(fig.id) === String(editorFigure.oldId));

// NEW (CORRECT):
const figuresBySrc = new Map<string, any>();
globalFigures.forEach(fig => { if (fig.src) figuresBySrc.set(fig.src, fig); });
const imageSrc = editorFigure.node.attrs.src;
const matchingFigure = figuresBySrc.get(imageSrc);
```

**Table Renumbering (Lines 4100-4150)**:
```typescript
// OLD (WRONG):
const matchingTable = globalTables.find(tbl => String(tbl.id) === String(editorTable.oldId));

// NEW (CORRECT):
const tablesByContent = new Map<string, any>();
globalTables.forEach(tbl => {
  if (tbl.content) {
    const contentKey = tbl.content.substring(0, 100);
    tablesByContent.set(contentKey, tbl);
  }
});
const tableContent = editorTable.node.textContent || "";
const contentKey = tableContent.substring(0, 100);
const matchingTable = tablesByContent.get(contentKey);
```

### 3. Sidebar Display Showing Wrong Figure/Table Numbers
**Problem**: Sidebar was showing `Figure 1`, `Figure 2` based on array indices instead of actual figure IDs.

**Solution**: Updated `Project-tiptap.jsx` to display actual IDs:
```jsx
// OLD (WRONG):
Figure {index + 1}

// NEW (CORRECT):
Figure {figure.id}
```

## Expected Behavior After Fixes

### ✅ Caption Persistence
- Empty captions no longer cause figures/tables to disappear from sidebar
- Users can clear captions and items remain visible
- Caption editing works without items vanishing

### ✅ Correct New Image Insertion
- New image inserted above existing Figure 1 becomes Figure 1 with empty caption
- Original Figure 1 becomes Figure 2 (keeping its caption)
- Original Figure 2 becomes Figure 3 (keeping its caption)
- All captions stay with their correct images

### ✅ Sidebar Display Accuracy
- Sidebar shows correct figure numbers: Figure 1, Figure 2, Figure 3, etc.
- Numbers match the actual figure IDs in the database
- No more confusion between array indices and figure IDs

## Testing Instructions

1. **Test Caption Persistence**:
   - Add images with captions
   - Clear some captions
   - Verify figures stay visible in sidebar

2. **Test New Image Insertion**:
   - Add Figure 1 with caption "First Image"
   - Add Figure 2 with caption "Second Image"  
   - Insert new image above Figure 1
   - Verify: New image becomes Figure 1 (empty caption), others shift correctly

3. **Test Sidebar Display**:
   - Verify sidebar shows "Figure 1", "Figure 2", etc.
   - Verify numbers match figure positions in editor

## Technical Details

### Database Schema
- Uses individual rows: `chapterdetailsfigures`, `chapterdetailstables`
- Each row: `id`, `position`, `title`, `src/content`, `sectionId`, etc.

### Matching Strategy
- **Figures**: By image src (base64 data) - immutable property
- **Tables**: By content hash (first 100 chars) - identifies unique tables

### Key Functions Modified
- `handleFigureBlur()` - Lines 2700-2750
- `handleTableBlur()` - Lines 1895-1930  
- `renumberTablesAndFigures()` - Lines 4100-4350
- Sidebar display in `Project-tiptap.jsx`

### Logging Added
Comprehensive console logging for debugging:
- Figure/table matching during renumbering
- Empty caption saves
- New image creation and positioning
- Database operations

All fixes maintain backward compatibility and preserve existing functionality while solving the caption management issues.