// Everything the notes editor in bible-reader.html uses, exposed as window.Tiptap
export { Editor, Node, Extension, mergeAttributes, generateHTML } from '@tiptap/core';
export { default as StarterKit } from '@tiptap/starter-kit';
export { default as Highlight } from '@tiptap/extension-highlight';
export { default as Placeholder } from '@tiptap/extension-placeholder';
export { Plugin, PluginKey } from '@tiptap/pm/state';
export { Decoration, DecorationSet } from '@tiptap/pm/view';
