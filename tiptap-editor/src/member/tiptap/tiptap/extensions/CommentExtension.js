import { Mark, mergeAttributes } from '@tiptap/core';

/**
 * Enhanced Comment Extension that creates visible markers on selected text
 * Similar to Google Docs or Tiptap Pro comment highlighting
 */
export const CommentMark = Mark.create({
  name: 'commentMark',

  addOptions() {
    return {
      HTMLAttributes: {},
      onCommentClick: null,
    };
  },

  onCreate() {
    console.log('CommentMark extension created successfully!');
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
          return {
            commentId: element.getAttribute('data-comment-id'),
            commentUser: element.getAttribute('data-comment-user'),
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
        return commands.setMark(this.name, attributes);
      },
      toggleCommentMark: (attributes) => ({ commands }) => {
        return commands.toggleMark(this.name, attributes);
      },
      unsetCommentMark: () => ({ commands }) => {
        return commands.unsetMark(this.name);
      },
    };
  },
});

// Also export as default for compatibility
export default CommentMark;
