import { Mark, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    commentMark: {
      /**
       * Set a comment mark
       */
      setCommentMark: (attributes: { commentId: string; commentUser?: string }) => ReturnType;
      /**
       * Toggle a comment mark
       */
      toggleCommentMark: (attributes: { commentId: string; commentUser?: string }) => ReturnType;
      /**
       * Unset a comment mark
       */
      unsetCommentMark: () => ReturnType;
    };
  }
}

export interface CommentMarkOptions {
  HTMLAttributes: Record<string, any>;
  onCommentClick: ((commentId: string) => void) | null;
}

/**
 * Enhanced Comment Extension that creates visible markers on selected text
 * Similar to Google Docs or Tiptap Pro comment highlighting
 */
export const CommentMark = Mark.create<CommentMarkOptions>({
  name: 'commentMark',

  // Make it non-inclusive so typing after comment doesn't continue the mark
  inclusive: false,

  addOptions() {
    return {
      HTMLAttributes: {},
      onCommentClick: null,
    };
  },

  onCreate() {
    console.log('✅ CommentMark extension created successfully!');
  },

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: element => element.getAttribute('data-comment-id'),
        renderHTML: attributes => {
          if (!attributes.commentId) {
            return {};
          }
          return {
            'data-comment-id': attributes.commentId,
          };
        },
      },
      commentUser: {
        default: null,
        parseHTML: element => element.getAttribute('data-comment-user'),
        renderHTML: attributes => {
          if (!attributes.commentUser) {
            return {};
          }
          return {
            'data-comment-user': attributes.commentUser,
          };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'mark[data-comment-id]',
        getAttrs: element => {
          const dom = element as HTMLElement;
          return {
            commentId: dom.getAttribute('data-comment-id'),
            commentUser: dom.getAttribute('data-comment-user'),
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'mark',
      mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
        {
          class: 'comment-highlight',
          style: 'background-color: rgba(255, 215, 0, 0.3); cursor: pointer; border-bottom: 2px solid #ffd700; position: relative;',
        }
      ),
      0,
    ];
  },

  addCommands() {
    return {
      setCommentMark: (attributes) => ({ commands }) => {
        console.log('🔵 setCommentMark called with:', attributes);
        return commands.setMark(this.name, attributes);
      },
      toggleCommentMark: (attributes) => ({ commands }) => {
        console.log('🔵 toggleCommentMark called with:', attributes);
        return commands.toggleMark(this.name, attributes);
      },
      unsetCommentMark: () => ({ commands }) => {
        console.log('🔵 unsetCommentMark called');
        return commands.unsetMark(this.name);
      },
    };
  },
});

// Also export as default for compatibility
export default CommentMark;
