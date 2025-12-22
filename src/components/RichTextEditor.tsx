import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from 'tiptap-markdown';
import Placeholder from '@tiptap/extension-placeholder';
import { Bold, Italic, List, ListOrdered } from 'lucide-react';
import { useEffect } from 'react';
import { marked } from 'marked';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    label: string;
    className?: string;
}

export default function RichTextEditor({ value, onChange, placeholder, label, className }: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            Markdown,
            Placeholder.configure({
                placeholder: placeholder || 'Type something...',
            }),
        ],
        content: value, // Initial content might effectively be plain text if passed directly, handled by useEffect
        onUpdate: ({ editor }) => {
            const markdownOutput = (editor.storage as any).markdown.getMarkdown();
            onChange(markdownOutput);
        },
        editorProps: {
            attributes: {
                class: 'prose prose-invert prose-sm max-w-none min-h-[120px] p-4 focus:outline-none',
            },
        },
    });

    // Sync external value changes (e.g. initial load or reset)
    useEffect(() => {
        if (editor && value !== (editor.storage as any).markdown.getMarkdown()) {
            // Parse markdown to HTML to ensure WYSIWYG rendering
            const htmlContent = marked.parse(value, { async: false }) as string;
            editor.commands.setContent(htmlContent);
        }
    }, [value, editor]);

    if (!editor) {
        return null;
    }

    const ToolbarButton = ({ onClick, isActive, icon: Icon, title }: any) => (
        <button
            type="button"
            onClick={onClick}
            className={`p-1.5 rounded transition-colors ${isActive ? 'bg-purple-500/20 text-purple-300' : 'text-gray-400 hover:text-white hover:bg-white/10'
                }`}
            title={title}
        >
            <Icon size={16} />
        </button>
    );

    return (
        <div className={`flex flex-col gap-2 ${className}`}>
            <label className="block text-sm font-medium text-gray-300">
                {label}
            </label>

            <div className="relative rounded-xl border border-white/10 bg-black/20 overflow-hidden min-h-[150px] transition-all focus-within:ring-2 focus-within:ring-purple-500/50">
                {/* Toolbar */}
                <div className="flex items-center gap-1 p-2 border-b border-white/5 bg-white/5">
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        isActive={editor.isActive('bold')}
                        icon={Bold}
                        title="Bold"
                    />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        isActive={editor.isActive('italic')}
                        icon={Italic}
                        title="Italic"
                    />
                    <div className="w-px h-4 bg-white/10 mx-1" />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleBulletList().run()}
                        isActive={editor.isActive('bulletList')}
                        icon={List}
                        title="Bullet List"
                    />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleOrderedList().run()}
                        isActive={editor.isActive('orderedList')}
                        icon={ListOrdered}
                        title="Ordered List"
                    />
                </div>

                {/* Editor Content */}
                <EditorContent editor={editor} />
            </div>

            <style>{`
                .tiptap p.is-editor-empty:first-child::before {
                    color: #6b7280;
                    content: attr(data-placeholder);
                    float: left;
                    height: 0;
                    pointer-events: none;
                }
            `}</style>
        </div>
    );
}
