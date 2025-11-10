import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';

// Custom suggestion system for adviser/student workflow
export const SuggestionExtension = Extension.create({
    name: 'suggestions',

    addOptions() {
        return {
            HTMLAttributes: {},
            onSuggestionClick: () => {},
            enabled: false,
        };
    },

    addStorage() {
        return {
            suggestions: new Map(),
            nextId: 1,
        };
    },

    addCommands() {
        return {
            addSuggestion: (text, position) => ({ tr, dispatch, state }) => {
                if (!dispatch) return false;

                const suggestionId = `suggestion-${this.storage.nextId++}`;
                const from = position || state.selection.from;
                const to = position ? position + text.length : state.selection.to;

                // Insert the suggestion text
                tr.insertText(text, from, to);
                
                // Store suggestion metadata
                this.storage.suggestions.set(suggestionId, {
                    id: suggestionId,
                    text,
                    from,
                    to: from + text.length,
                    status: 'pending',
                    author: 'adviser',
                    timestamp: Date.now(),
                });

                return true;
            },
            acceptSuggestion: (suggestionId) => ({ tr, dispatch, state }) => {
                if (!dispatch) return false;
                
                const suggestion = this.storage.suggestions.get(suggestionId);
                if (suggestion) {
                    suggestion.status = 'accepted';
                    this.storage.suggestions.set(suggestionId, suggestion);
                }
                return true;
            },
            rejectSuggestion: (suggestionId) => ({ tr, dispatch, state }) => {
                if (!dispatch) return false;
                
                const suggestion = this.storage.suggestions.get(suggestionId);
                if (suggestion) {
                    // Remove the suggestion text
                    tr.delete(suggestion.from, suggestion.to);
                    this.storage.suggestions.delete(suggestionId);
                }
                return true;
            },
            enableSuggestionMode: () => ({ tr, dispatch, state }) => {
                this.options.enabled = true;
                return true;
            },
            disableSuggestionMode: () => ({ tr, dispatch, state }) => {
                this.options.enabled = false;
                return true;
            },
        };
    },

    addProseMirrorPlugins() {
        const suggestionKey = new PluginKey('suggestions');
        
        return [
            new Plugin({
                key: suggestionKey,
                state: {
                    init() {
                        return DecorationSet.empty;
                    },
                    apply: (tr, oldState, oldEditorState, newEditorState) => {
                        // Create decorations for pending suggestions
                        const decorations = [];
                        
                        this.storage.suggestions.forEach((suggestion) => {
                            if (suggestion.status === 'pending') {
                                const decoration = Decoration.inline(
                                    suggestion.from,
                                    suggestion.to,
                                    {
                                        class: 'suggestion-pending',
                                        // Use red background to indicate adviser suggestions to students
                                        style: 'background-color: rgba(255, 0, 0, 0.12); border-bottom: 2px solid red; cursor: pointer;',
                                        'data-suggestion-id': suggestion.id,
                                        title: `Suggestion by ${suggestion.author}: "${suggestion.text}"`
                                    }
                                );
                                decorations.push(decoration);
                            }
                        });

                        return DecorationSet.create(newEditorState.doc, decorations);
                    }
                },
                props: {
                    decorations(state) {
                        return this.getState(state);
                    },
                    handleTextInput: (view, from, to, text) => {
                        // Auto-create suggestions when in adviser mode
                        if (this.options.enabled) {
                            const suggestionId = `suggestion-${this.storage.nextId++}`;

                            // Store suggestion metadata for the exact range about to be inserted
                            this.storage.suggestions.set(suggestionId, {
                                id: suggestionId,
                                text,
                                from,
                                to: from + text.length,
                                status: 'pending',
                                author: 'adviser',
                                timestamp: Date.now(),
                            });

                            // Do not stop the native input; return false so text is still inserted.
                            return false;
                        }
                        return false;
                    },
                    handleClick: (view, pos, event) => {
                        // Handle clicks on suggestions
                        const target = event.target;
                        const suggestionId = target.getAttribute('data-suggestion-id');
                        
                        if (suggestionId) {
                            this.options.onSuggestionClick(suggestionId, this.storage.suggestions.get(suggestionId));
                            return true;
                        }
                        return false;
                    }
                }
            })
        ];
    },

    addGlobalAttributes() {
        return [
            {
                types: ['textStyle'],
                attributes: {
                    suggestionId: {
                        default: null,
                        parseHTML: element => element.getAttribute('data-suggestion-id'),
                        renderHTML: attributes => {
                            if (!attributes.suggestionId) {
                                return {};
                            }
                            return {
                                'data-suggestion-id': attributes.suggestionId,
                            };
                        },
                    },
                },
            },
        ];
    },
});

export default SuggestionExtension;
