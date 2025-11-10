import { Extension } from '@tiptap/core';

export const PageBreak = Extension.create({
  name: 'pageBreak',
  
  addCommands() {
    return {
      insertPageBreak: () => ({ commands }) => {
        return commands.insertContent({
          type: 'pageBreak',
        });
      },
    };
  },
  
  addNodeView() {
    return () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div style="border-top: 2px dashed #ccc; margin: 1.5rem 0; text-align: center; position: relative; page-break-before: always;">
          <span style="background: white; padding: 0 10px; color: #999; font-size: 0.8rem;">▼ Page Break ▼</span>
        </div>
      `;
      return {
        dom: container,
      };
    };
  },
  
  parseHTML() {
    return [
      {
        tag: 'div[data-type="page-break"]',
      },
    ];
  },
  
  renderHTML() {
    return ['div', { 'data-type': 'page-break' }];
  },
});
