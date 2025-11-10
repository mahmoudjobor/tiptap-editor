# Section-Specific Comment System

## Overview
The editor-specific comment system now works **exactly like footnotes** - each section has its own separate comments that are stored independently.

## How It Works

### Storage Strategy
- **Global Comments**: `global_project_comments_{projectId}` - Shared across ALL sections
- **Section Comments**: `tiptap_comments_section_{sectionId}` - Unique per section

### Example
```
Introduction (Section ID: 1)
  → Storage key: tiptap_comments_section_1
  → Comments visible only in Introduction

Methodology (Section ID: 2)
  → Storage key: tiptap_comments_section_2
  → Comments visible only in Methodology

Literature Review (Section ID: 3)
  → Storage key: tiptap_comments_section_3
  → Comments visible only in Literature Review
```

## Behavior

### When You Switch Sections:
1. **Editor comments change** (like footnotes)
   - Introduction has its own yellow markers
   - Methodology has different yellow markers
   - Each section's comments are isolated

2. **Global comments stay the same** (orange sidebar)
   - Always visible regardless of section
   - Shared across entire project

## Visual Example

```
┌─────────────────────────────────────────────────────────────┐
│  INTRODUCTION SECTION                                        │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  This is some text with [yellow marker¹] for comment.       │
│  Another paragraph with [yellow marker²] here.              │
│                                                              │
│  📝 Section Comments (2)  [Show ▼]                           │
│  ┌────────────────────────────────────────────┐             │
│  │ 1. "some text" - John: Great point!        │             │
│  │ 2. "Another paragraph" - Jane: Check this  │             │
│  └────────────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────┘

   [User switches to Methodology →]

┌─────────────────────────────────────────────────────────────┐
│  METHODOLOGY SECTION                                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  The research approach [yellow marker¹] was chosen...       │
│                                                              │
│  📝 Section Comments (1)  [Show ▼]                           │
│  ┌────────────────────────────────────────────┐             │
│  │ 1. "research approach" - Advisor: Explain  │             │
│  └────────────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────┘

NOTE: Introduction comments are NOT visible here!
      They're stored separately in tiptap_comments_section_1
```

## Code Changes

### 1. CommentManagerEnhanced.jsx
```javascript
// OLD - Single storage for all sections
const STORAGE_KEY = 'tiptap_comments_v1';
const loadComments = () => { ... };
const saveComments = (comments) => { ... };

// NEW - Section-specific storage
const getStorageKey = (sectionId) => {
    return sectionId ? `tiptap_comments_section_${sectionId}` : 'tiptap_comments_v1';
};
const loadComments = (sectionId) => { ... };
const saveComments = (comments, sectionId) => { ... };
```

### 2. Component Changes
```javascript
// OLD
const CommentManager = forwardRef(({ editorRef }, ref) => {
    const [comments, setComments] = useState(loadComments());
    
    useEffect(() => {
        saveComments(comments);
    }, [comments]);
});

// NEW - Reload when section changes
const CommentManager = forwardRef(({ editorRef, sectionId }, ref) => {
    const [comments, setComments] = useState(() => loadComments(sectionId));
    
    // Reload comments when section changes
    useEffect(() => {
        console.log('📝 Loading comments for section:', sectionId);
        setComments(loadComments(sectionId));
        setActiveCommentId(null); // Clear active comment
    }, [sectionId]);
    
    useEffect(() => {
        saveComments(comments, sectionId);
    }, [comments, sectionId]);
});
```

### 3. TiptapEditor Integration
```tsx
// Pass sectionId from selectedChapterDetailsFinal
<CommentManager
  ref={commentManagerRef}
  editorRef={{ current: editor }}
  sectionId={selectedChapterDetailsFinal?.id}
/>
```

## Testing

### Test 1: Section Independence
1. Open **Introduction** section
2. Select text → Add comment → See yellow marker
3. Switch to **Methodology** section
4. **Expected**: Yellow markers from Introduction are GONE
5. Add new comment in Methodology
6. Switch back to **Introduction**
7. **Expected**: Original Introduction comments are BACK

### Test 2: Global vs Section Comments
1. Click **Global Comments** (orange button)
2. Add global comment "Project-wide feedback"
3. Switch between sections (Intro → Methods → Results)
4. **Expected**: Global comment visible in ALL sections
5. Add section comment in each section
6. **Expected**: Section comments change, global stays same

### Test 3: LocalStorage Verification
Open browser DevTools → Application → Local Storage:
```
Key: tiptap_comments_section_1
Value: [{"id":"abc","text":"Introduction comment",...}]

Key: tiptap_comments_section_2
Value: [{"id":"xyz","text":"Methodology comment",...}]

Key: global_project_comments_123
Value: [{"id":"def","text":"Global feedback",...}]
```

## Summary

| Feature | Global Comments | Section Comments |
|---------|----------------|------------------|
| **Location** | Orange sidebar (left) | Yellow markers + bottom panel |
| **Scope** | Entire project | Current section only |
| **Storage** | `global_project_comments_{projectId}` | `tiptap_comments_section_{sectionId}` |
| **Visibility** | Always visible | Changes with section |
| **Use Case** | Advisor feedback across project | Student notes per section |
| **Theme** | Orange | Yellow/Blue |

✅ **Result**: Complete separation like footnotes - each section has its own independent comment system!
