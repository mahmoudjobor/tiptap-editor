# MTP Enhanced Tiptap Editor Integration

This directory contains the enhanced Tiptap editor integration for the MTP (My Thesis Panel) project. The enhanced editor adds advanced features from the text-editor-tiptap project while preserving all existing functionality.

## 📁 Directory Structure

```
/mtp/client/src/member/tiptap/
├── components/              # Enhanced editor components
│   ├── EnhancedTiptapEditor.jsx    # Full-featured editor with all extensions
│   ├── TiptapToolbar.jsx           # Advanced formatting toolbar
│   ├── FootnotesPanel.jsx          # Footnote management panel
│   └── SuggestionManager.jsx       # Suggestion review dialog
├── extensions/              # Custom Tiptap extensions
│   ├── AdvancedSuggestionMark.js   # Suggestion marking system
│   ├── PageBreak.js               # Page break insertion
│   └── SuggestionExtension.js     # Suggestion handling extension
├── utils/                   # Utility functions
│   ├── fontLoader.js              # Google Fonts integration
│   └── footnoteRenumber.js        # Footnote numbering logic
├── ui/                      # UI components (existing)
├── lib/                     # Library functions (existing)
├── TiptapEditor.jsx         # Original basic editor (preserved)
├── MTPEnhancedEditor.jsx    # Main integration component
├── MTPEditorExample.jsx     # Example usage component
└── README.md               # This file
```

## 🚀 Quick Start

### Basic Integration

Replace your existing TiptapEditor with the enhanced version:

```jsx
import MTPEnhancedEditor from './member/tiptap/MTPEnhancedEditor';

function MyComponent() {
  const [content, setContent] = useState('');
  
  return (
    <MTPEnhancedEditor
      content={content}
      onChange={setContent}
      useEnhanced={true}
      role="student"
    />
  );
}
```

### Advanced Usage

```jsx
<MTPEnhancedEditor
  content={content}
  onChange={handleContentChange}
  useEnhanced={true}           // Enable enhanced features
  role="adviser"               // Role-based permissions
  suggestionMode={true}        // Enable suggestion system
  onSuggestionClick={handleSuggestion}
/>
```

## 🎯 Key Features

### ✨ Enhanced Formatting
- **Font Selection**: Choose from Google Fonts library
- **Advanced Colors**: Text and highlight color pickers
- **Typography**: Font size, line height, subscript, superscript
- **Alignment**: Text alignment and indentation controls

### 📝 Footnotes System
- **Easy Creation**: Add footnotes with dedicated toolbar button
- **Management Panel**: Side panel for viewing and editing all footnotes
- **Auto-numbering**: Automatic footnote numbering and renumbering
- **Rich Content**: HTML content support in footnotes

### 💬 Suggestion System
- **Collaborative Editing**: Mark text for review with suggestions
- **Role-based Workflow**: Different capabilities for students vs advisers
- **Review Levels**: 3-tier suggestion review system
- **Accept/Reject**: Interactive suggestion management

### 📄 Document Features
- **DOCX Import/Export**: Import Word documents and export to DOCX
- **Page Breaks**: Professional document formatting
- **Advanced Tables**: Enhanced table editing with merge/split
- **Image Support**: Image insertion and management

### 🔧 Technical Features
- **Backwards Compatible**: Existing TiptapEditor continues to work
- **Progressive Enhancement**: New features are opt-in
- **Modular Architecture**: Components can be used independently
- **Event-driven**: Loose coupling through custom events

## 🛠️ Dependencies

The following dependencies have been added to support enhanced features:

### Core Dependencies
- `@mui/material@^7.3.1` - Material-UI components
- `@mui/icons-material@^7.3.1` - Material-UI icons
- `@emotion/react@^11.14.0` - Emotion CSS-in-JS
- `@emotion/styled@^11.14.1` - Emotion styled components

### Tiptap Extensions (Updated to v3.2.0)
- `@tiptap/core@^3.2.0`
- `@tiptap/react@^3.2.0`
- `@tiptap/starter-kit@^3.2.0`
- Various extension packages for advanced functionality

### Document Processing
- `docx@^9.5.1` - DOCX file generation
- `mammoth@^1.10.0` - DOCX to HTML conversion
- `html-to-docx@^1.8.0` - HTML to DOCX conversion
- `file-saver@^2.0.5` - File download utility

### Footnotes & Pagination
- `tiptap-footnotes@^2.0.4` - Footnotes extension
- `tiptap-pagination-breaks@^1.0.3` - Page break support

### Typography
- `tiptap-extension-font-size@^1.2.0` - Font size control
- `tiptap-extension-line-height@^1.0.0` - Line height control

## 🎨 Usage Examples

### Example 1: Basic Enhanced Editor

```jsx
import MTPEnhancedEditor from './member/tiptap/MTPEnhancedEditor';

function DocumentEditor() {
  const [content, setContent] = useState('<h1>My Document</h1>');
  
  return (
    <MTPEnhancedEditor
      content={content}
      onChange={setContent}
      useEnhanced={true}
    />
  );
}
```

### Example 2: Student-Adviser Workflow

```jsx
function CollaborativeEditor({ userRole, documentId }) {
  const [content, setContent] = useState('');
  const [suggestionMode, setSuggestionMode] = useState(userRole === 'adviser');
  
  const handleSuggestionAction = async (suggestionId, action) => {
    // Handle suggestion accept/reject
    await api.updateSuggestion(documentId, suggestionId, action);
  };
  
  return (
    <MTPEnhancedEditor
      content={content}
      onChange={setContent}
      role={userRole}
      suggestionMode={suggestionMode}
      onSuggestionAccept={(id) => handleSuggestionAction(id, 'accept')}
      onSuggestionReject={(id) => handleSuggestionAction(id, 'reject')}
    />
  );
}
```

### Example 3: Feature Toggle

```jsx
function FlexibleEditor() {
  const [mode, setMode] = useState('enhanced');
  
  return (
    <div>
      <button onClick={() => setMode(mode === 'basic' ? 'enhanced' : 'basic')}>
        Switch to {mode === 'basic' ? 'Enhanced' : 'Basic'} Mode
      </button>
      
      <MTPEnhancedEditor
        content={content}
        onChange={setContent}
        useEnhanced={mode === 'enhanced'}
      />
    </div>
  );
}
```

## 🔄 Migration Guide

### From Basic TiptapEditor

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Update Import**:
   ```jsx
   // Before
   import TiptapEditor from './member/tiptap/TiptapEditor';
   
   // After
   import MTPEnhancedEditor from './member/tiptap/MTPEnhancedEditor';
   ```

3. **Update Component**:
   ```jsx
   // Before
   <TiptapEditor content={content} onChange={onChange} />
   
   // After (backwards compatible)
   <MTPEnhancedEditor content={content} onChange={onChange} useEnhanced={false} />
   
   // Or with enhancements
   <MTPEnhancedEditor content={content} onChange={onChange} useEnhanced={true} />
   ```

### Preserving Existing Functionality

- **Original TiptapEditor**: Still available and unchanged
- **Existing Props**: All existing props are supported
- **Styling**: CSS classes and styling are preserved
- **Events**: All existing events continue to work

## 📚 API Reference

### MTPEnhancedEditor Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `content` | `string` | `''` | HTML content for the editor |
| `onChange` | `function` | `() => {}` | Callback when content changes |
| `useEnhanced` | `boolean` | `false` | Enable enhanced features |
| `role` | `'student'` \| `'adviser'` | `'student'` | User role for permissions |
| `suggestionMode` | `boolean` | `false` | Enable suggestion system |
| `onSuggestionClick` | `function` | - | Handle suggestion clicks |
| `onSuggestionAccept` | `function` | - | Handle suggestion acceptance |
| `onSuggestionReject` | `function` | - | Handle suggestion rejection |

### Events

The enhanced editor emits custom events for component communication:

- `toggle-footnotes` - Toggle footnotes panel
- `addFootnote` - Add new footnote
- `footnotesPanelToggle` - Footnotes panel state change

## 🎯 Customization

### Custom Extensions

Add your own Tiptap extensions by placing them in the `extensions/` directory:

```jsx
// extensions/MyCustomExtension.js
import { Extension } from '@tiptap/core';

export const MyCustomExtension = Extension.create({
  name: 'myCustomExtension',
  // Extension implementation
});
```

### Styling

The enhanced editor uses Material-UI theming. Customize appearance by wrapping with a ThemeProvider:

```jsx
import { ThemeProvider, createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#your-color' }
  }
});

<ThemeProvider theme={theme}>
  <MTPEnhancedEditor ... />
</ThemeProvider>
```

## 🐛 Troubleshooting

### Common Issues

1. **Dependencies**: Run `npm install` after integration
2. **Material-UI**: Ensure proper ThemeProvider setup
3. **Font Loading**: Google Fonts require internet connection
4. **Memory**: Large documents may impact performance

### Debug Mode

Enable console logging for debugging:

```jsx
<MTPEnhancedEditor
  {...props}
  debug={true}  // Enable debug logging
/>
```

## 🤝 Contributing

1. Keep the existing `TiptapEditor.jsx` unchanged
2. Add new features as separate components
3. Use progressive enhancement patterns
4. Test backwards compatibility
5. Update documentation

## 📄 License

This integration maintains the same license as the parent MTP project.