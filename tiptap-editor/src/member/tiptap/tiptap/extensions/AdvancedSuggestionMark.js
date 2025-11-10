import { Mark } from '@tiptap/core';
import { Plugin, PluginKey } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';

export const AdvancedSuggestionMark = Mark.create({
    name: 'suggestion',

    addOptions() {
        return {
            HTMLAttributes: {},
        };
    },

    addAttributes() {
        return {
            id: {
                default: null,
                parseHTML: element => element.getAttribute('data-suggestion-id'),
                renderHTML: attributes => {
                    if (!attributes.id) {
                        return {};
                    }
                    return {
                        'data-suggestion-id': attributes.id,
                    };
                },
            },
            author: {
                default: 'adviser',
                parseHTML: element => element.getAttribute('data-author'),
                renderHTML: attributes => ({
                    'data-author': attributes.author,
                }),
            },
            status: {
                default: 'pending',
                parseHTML: element => element.getAttribute('data-status'),
                renderHTML: attributes => ({
                    'data-status': attributes.status,
                }),
            },
            level: {
                default: 1,
                parseHTML: element => {
                    const v = element.getAttribute('data-level');
                    return v ? parseInt(v, 10) : 1;
                },
                renderHTML: attributes => ({
                    'data-level': attributes.level,
                }),
            },
            timestamp: {
                default: null,
                parseHTML: element => element.getAttribute('data-timestamp'),
                renderHTML: attributes => ({
                    'data-timestamp': attributes.timestamp,
                }),
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'span[data-suggestion-id]',
                // Priority: ensure this parser runs for any span with data-suggestion-id
                priority: 100,
                // Preserve all attributes when parsing
                getAttrs: (element) => {
                    const suggestionId = element.getAttribute('data-suggestion-id');
                    if (!suggestionId) {
                        console.log('⚠️ parseHTML: No suggestion-id found on span');
                        return false;
                    }
                    
                    const attrs = {
                        id: suggestionId,
                        author: element.getAttribute('data-author') || 'adviser',
                        status: element.getAttribute('data-status') || 'pending',
                        level: parseInt(element.getAttribute('data-level') || '1', 10),
                        timestamp: element.getAttribute('data-timestamp') || Date.now().toString(),
                    };
                    
                    console.log('✅ parseHTML: Parsing suggestion mark:', attrs);
                    return attrs;
                },
            },
        ];
    },

    renderHTML({ mark, HTMLAttributes }) {
        // CRITICAL: Use mark.attrs to get the actual attribute values from the mark
        const attrs = mark?.attrs || {};
        const status = attrs.status || HTMLAttributes.status || 'pending';
        const author = attrs.author || HTMLAttributes.author || 'adviser';
        const level = attrs.level || HTMLAttributes.level || 1;
        const id = attrs.id || HTMLAttributes.id || HTMLAttributes['data-suggestion-id'];
        const timestamp = attrs.timestamp || HTMLAttributes.timestamp || HTMLAttributes['data-timestamp'] || Date.now().toString();
        
        console.log('🎨 renderHTML: mark.attrs =', attrs);
        console.log('🎨 renderHTML: Using level =', level);
        
        let className = 'suggestion';
        let style = '';
        
        if (status === 'pending') {
            className += ' suggestion-pending';
            // adviser suggestions should show a red-ish pending background for students
            style = 'background-color: rgba(255, 0, 0, 0.12); border-bottom: 2px solid red; cursor: pointer; position: relative;';
        } else if (status === 'accepted') {
            className += ' suggestion-accepted';
            style = 'background-color: rgba(0, 255, 0, 0.1);';
        } else if (status === 'rejected') {
            className += ' suggestion-rejected';
            style = 'background-color: rgba(255, 0, 0, 0.1); text-decoration: line-through;';
        }

        // Build attributes object with all data attributes
        const finalAttrs = {
            class: className,
            style,
            title: `Suggestion by ${author} (Level ${level})`,
            'data-suggestion-id': id,
            'data-author': author,
            'data-status': status,
            'data-level': level.toString(),
            'data-timestamp': timestamp.toString(),
        };

        console.log('🎨 renderHTML: Final attrs with level:', finalAttrs['data-level']);

        return [
            'span',
            finalAttrs,
            0,
        ];
    },

    addCommands() {
        return {
            setSuggestionMark: (attributes) => ({ commands }) => {
                return commands.setMark(this.name, attributes);
            },
            toggleSuggestionMark: (attributes) => ({ commands }) => {
                return commands.toggleMark(this.name, attributes);
            },
            unsetSuggestionMark: () => ({ commands }) => {
                return commands.unsetMark(this.name);
            },
            updateSuggestionStatus: (suggestionId, status) => ({ tr, state, dispatch }) => {
                if (!dispatch) return false;

                let updated = false;
                const newTr = tr;

                state.doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach((mark) => {
                            if (mark.type.name === 'suggestion' && mark.attrs.id === suggestionId) {
                                const newMark = mark.type.create({
                                    ...mark.attrs,
                                    status,
                                });
                                newTr.removeMark(pos, pos + node.nodeSize, mark);
                                newTr.addMark(pos, pos + node.nodeSize, newMark);
                                updated = true;
                            }
                        });
                    }
                });

                if (updated) {
                    dispatch(newTr);
                    return true;
                }
                return false;
            },
            updateSuggestionLevel: (suggestionId, level) => ({ tr, state, dispatch }) => {
                if (!dispatch) return false;

                console.log('🔄 updateSuggestionLevel command called:', { suggestionId, level });

                let updated = false;
                let updatedCount = 0;
                const newTr = tr;

                state.doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach((mark) => {
                            console.log('🔍 Checking mark:', { 
                                markType: mark.type.name, 
                                markId: mark.attrs.id, 
                                currentLevel: mark.attrs.level,
                                targetId: suggestionId 
                            });
                            
                            if (mark.type.name === 'suggestion' && mark.attrs.id === suggestionId) {
                                console.log('✅ MATCH! Found suggestion mark with id:', suggestionId);
                                console.log('📝 Current attrs:', mark.attrs);
                                const newMark = mark.type.create({
                                    ...mark.attrs,
                                    level,
                                });
                                console.log('✅ Created new mark with level:', newMark.attrs.level);
                                newTr.removeMark(pos, pos + node.nodeSize, mark);
                                newTr.addMark(pos, pos + node.nodeSize, newMark);
                                updated = true;
                                updatedCount++;
                            }
                        });
                    }
                });

                if (updated) {
                    console.log(`✅ updateSuggestionLevel: Updated ${updatedCount} mark(s) with new level:`, level);
                    dispatch(newTr);
                    return true;
                }
                console.warn('⚠️ updateSuggestionLevel: No suggestion found with id:', suggestionId);
                return false;
            },
            // Mark suggestion as rejected (keep text but style it as rejected)
            rejectSuggestion: (suggestionId) => ({ tr, state, dispatch }) => {
                if (!dispatch) return false;

                let updated = false;
                const newTr = tr;

                state.doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach((mark) => {
                            if (mark.type.name === 'suggestion' && mark.attrs.id === suggestionId) {
                                const newMark = mark.type.create({
                                    ...mark.attrs,
                                    status: 'rejected',
                                });
                                newTr.removeMark(pos, pos + node.nodeSize, mark);
                                newTr.addMark(pos, pos + node.nodeSize, newMark);
                                updated = true;
                            }
                        });
                    }
                });

                if (updated) {
                    dispatch(newTr);
                    return true;
                }
                return false;
            },
            removeSuggestion: (suggestionId) => ({ tr, state, dispatch }) => {
                if (!dispatch) return false;

                let updated = false;
                const newTr = tr;
                const toDelete = [];

                state.doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach((mark) => {
                            if (mark.type.name === 'suggestion' && mark.attrs.id === suggestionId) {
                                toDelete.push({ from: pos, to: pos + node.nodeSize });
                            }
                        });
                    }
                });

                // Delete in reverse order to maintain positions
                toDelete.reverse().forEach(({ from, to }) => {
                    newTr.delete(from, to);
                    updated = true;
                });

                if (updated) {
                    dispatch(newTr);
                    return true;
                }

                return false;
            },
            // Accept suggestion: remove the suggestion mark but keep the text content
            acceptSuggestion: (suggestionId) => ({ tr, state, dispatch }) => {
                if (!dispatch) return false;

                console.log('✅ acceptSuggestion command called for:', suggestionId);

                let updated = false;
                const newTr = tr;

                state.doc.descendants((node, pos) => {
                    if (node.marks) {
                        node.marks.forEach((mark) => {
                            if (mark.type.name === 'suggestion' && mark.attrs.id === suggestionId) {
                                console.log('✅ Found suggestion mark to accept:', mark.attrs);
                                console.log('✅ Removing mark from position:', pos, 'to', pos + node.nodeSize);
                                newTr.removeMark(pos, pos + node.nodeSize, mark);
                                updated = true;
                            }
                        });
                    }
                });

                if (updated) {
                    console.log('✅ Suggestion mark removed - text is now normal');
                    dispatch(newTr);
                    return true;
                }

                console.warn('⚠️ No suggestion found to accept with id:', suggestionId);
                return false;
            },
        };
    },

    addProseMirrorPlugins() {
        return [
            new Plugin({
                key: new PluginKey('suggestionInteraction'),
                props: {
                    handleClick: (view, pos, event) => {
                        const { state } = view;
                        const { doc, selection } = state;
                        
                        // Check if click is on a suggestion
                        const clickPos = view.posAtCoords({ left: event.clientX, top: event.clientY });
                        if (!clickPos) return false;

                        const node = doc.nodeAt(clickPos.pos);
                        if (!node) return false;

                        const suggestionMark = node.marks.find(mark => mark.type.name === 'suggestion');
                        if (!suggestionMark) return false;

                        // Emit custom event for suggestion interaction
                        const suggestionEvent = new CustomEvent('suggestionClick', {
                            detail: {
                                id: suggestionMark.attrs.id,
                                author: suggestionMark.attrs.author,
                                status: suggestionMark.attrs.status,
                                level: suggestionMark.attrs.level || 1,
                                timestamp: suggestionMark.attrs.timestamp,
                                position: clickPos.pos,
                                text: node.textContent,
                            },
                        });
                        
                        view.dom.dispatchEvent(suggestionEvent);
                        return true;
                    },
                },
            }),
        ];
    },
});

export default AdvancedSuggestionMark;
