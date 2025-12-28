import React, { useState, useRef, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Bot, User, Rocket, Sparkles, Copy, Check,
  Loader2, Code2, X, Paperclip, File, FolderTree,
  MessageSquare, Plus, ChevronRight, ChevronDown,
  Play, Download, FileCode, FileText, FileJson, Image,
  Zap, Eye, PanelLeftClose, PanelLeft, Trash2,
  FolderPlus, FilePlus, ExternalLink, Upload, AlertCircle
} from 'lucide-react';

const API_BASE = 'http://localhost:8000';

// ══════════════════════════════════════════════════════════════════════
// 🎯 TYPES
// ══════════════════════════════════════════════════════════════════════

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  timestamp: Date;
  isStreaming?: boolean;
  generatedFiles?: GeneratedFile[];
  attachedFiles?: AttachedFile[];
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

interface GeneratedFile {
  name: string;
  type: string;
  content: string;
  language: string;
}

interface AttachedFile {
  name: string;
  size: number;
  content: string;
}

interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  content?: string;
  language?: string;
  children?: FileNode[];
  isOpen?: boolean;
}

// ══════════════════════════════════════════════════════════════════════
// 🎨 HELPERS
// ══════════════════════════════════════════════════════════════════════

const getFileIcon = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'py': return <FileCode className="w-4 h-4 text-yellow-400" />;
    case 'js': return <FileCode className="w-4 h-4 text-yellow-300" />;
    case 'ts': case 'tsx': return <FileCode className="w-4 h-4 text-blue-400" />;
    case 'json': return <FileJson className="w-4 h-4 text-amber-400" />;
    case 'md': return <FileText className="w-4 h-4 text-slate-400" />;
    case 'html': return <FileCode className="w-4 h-4 text-orange-400" />;
    case 'css': return <FileCode className="w-4 h-4 text-blue-300" />;
    case 'xlsx': case 'xls': return <FileText className="w-4 h-4 text-green-500" />;
    case 'docx': case 'doc': return <FileText className="w-4 h-4 text-blue-500" />;
    case 'png': case 'jpg': case 'svg': return <Image className="w-4 h-4 text-purple-400" />;
    default: return <File className="w-4 h-4 text-slate-400" />;
  }
};

// ══════════════════════════════════════════════════════════════════════
// 📋 SIDEBAR - CONVERSATIONS
// ══════════════════════════════════════════════════════════════════════

const ConversationsSidebar: React.FC<{
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  collapsed: boolean;
}> = ({ conversations, activeId, onSelect, onNew, onDelete, collapsed }) => {
  if (collapsed) return null;
  
  return (
    <div className="w-64 bg-[#0a0a0f] border-r border-slate-800/50 flex flex-col h-full">
      <div className="p-3 border-b border-slate-800/50">
        <button
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-lg text-white font-medium transition-all shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" />
          محادثة جديدة
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
              activeId === conv.id 
                ? 'bg-slate-800/80 text-white' 
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 truncate text-sm">{conv.title}</span>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(conv.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
            </button>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-slate-800/50">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Sparkles className="w-3.5 h-3.5" />
          <span>CometX AI v2.0</span>
        </div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════
// 🗂️ FILE EXPLORER
// ══════════════════════════════════════════════════════════════════════

const FileExplorer: React.FC<{
  files: FileNode[];
  selectedFile: string | null;
  onSelectFile: (file: FileNode) => void;
  onToggleFolder: (id: string) => void;
  collapsed: boolean;
}> = ({ files, selectedFile, onSelectFile, onToggleFolder, collapsed }) => {
  if (collapsed) return null;

  const renderNode = (node: FileNode, depth: number = 0) => (
    <div key={node.id}>
      <div
        onClick={() => node.type === 'folder' ? onToggleFolder(node.id) : onSelectFile(node)}
        className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer transition-colors rounded-md mx-1 ${
          selectedFile === node.id 
            ? 'bg-cyan-500/20 text-cyan-300' 
            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {node.type === 'folder' ? (
          <>
            {node.isOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
            <FolderTree className="w-4 h-4 text-amber-400" />
          </>
        ) : (
          <>
            <span className="w-4" />
            {getFileIcon(node.name)}
          </>
        )}
        <span className="text-sm truncate">{node.name}</span>
      </div>
      {node.type === 'folder' && node.isOpen && node.children?.map(child => renderNode(child, depth + 1))}
    </div>
  );

  return (
    <div className="w-56 bg-[#0d0d14] border-r border-slate-800/50 flex flex-col">
      <div className="p-3 border-b border-slate-800/50 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">الملفات</span>
        <div className="flex gap-1">
          <button className="p-1 hover:bg-slate-800 rounded transition">
            <FilePlus className="w-4 h-4 text-slate-500" />
          </button>
          <button className="p-1 hover:bg-slate-800 rounded transition">
            <FolderPlus className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {files.map(node => renderNode(node))}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════
// 💬 CHAT MESSAGE
// ══════════════════════════════════════════════════════════════════════

const ChatMessage: React.FC<{ 
  message: Message; 
  onFileClick: (file: GeneratedFile) => void;
}> = ({ message, onFileClick }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const copyContent = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        const match = part.match(/```(\w+)?\n?([\s\S]*?)```/);
        if (match) {
          const [, lang = 'text', code] = match;
          return (
            <div key={index} className="my-3 rounded-lg overflow-hidden bg-[#0d1117] border border-slate-700/50">
              <div className="flex items-center justify-between px-4 py-2 bg-slate-800/60 border-b border-slate-700/50">
                <span className="text-xs font-mono text-slate-400">{lang}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(code.trim())}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> نسخ
                </button>
              </div>
              <pre className="p-4 text-sm overflow-x-auto">
                <code className="text-slate-300 font-mono">{code.trim()}</code>
              </pre>
            </div>
          );
        }
      }
      return <span key={index} className="whitespace-pre-wrap">{part}</span>;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group flex gap-3 p-4 ${isUser ? 'bg-transparent' : 'bg-slate-800/20'}`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
        isUser 
          ? 'bg-gradient-to-br from-blue-500 to-purple-600' 
          : 'bg-gradient-to-br from-cyan-500 to-emerald-500'
      }`}>
        {isUser ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-slate-300">
            {isUser ? 'أنت' : 'CometX AI'}
          </span>
          {message.model && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400">
              {message.model}
            </span>
          )}
          {message.isStreaming && (
            <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          )}
        </div>
        
        {/* Attached Files */}
        {message.attachedFiles && message.attachedFiles.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {message.attachedFiles.map((file, idx) => (
              <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/40 rounded-lg text-sm">
                <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-300">{file.name}</span>
                <span className="text-xs text-slate-500">({Math.round(file.size / 1024)}KB)</span>
              </div>
            ))}
          </div>
        )}
        
        <div className="text-slate-200 text-sm leading-relaxed">
          {renderContent(message.content)}
        </div>

        {message.generatedFiles && message.generatedFiles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {message.generatedFiles.map((file, idx) => (
              <button
                key={idx}
                onClick={() => onFileClick(file)}
                className="flex items-center gap-2 px-3 py-2 bg-slate-800/60 hover:bg-slate-700/60 border border-slate-700/50 rounded-lg transition group"
              >
                {getFileIcon(file.name)}
                <span className="text-sm text-slate-300">{file.name}</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400" />
              </button>
            ))}
          </div>
        )}
      </div>

      {!isUser && (
        <button
          onClick={copyContent}
          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-slate-700 rounded transition"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-500" />}
        </button>
      )}
    </motion.div>
  );
};

// ══════════════════════════════════════════════════════════════════════
// 🖥️ PREVIEW PANEL
// ══════════════════════════════════════════════════════════════════════

const PreviewPanel: React.FC<{
  content: string;
  language: string;
  fileName: string;
}> = ({ content, language, fileName }) => {
  const [previewMode, setPreviewMode] = useState<'code' | 'preview'>('code');
  const isPreviewable = ['html', 'markdown', 'md'].includes(language);

  return (
    <div className="h-full flex flex-col bg-[#0d0d14]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800/50">
        <div className="flex items-center gap-2">
          {getFileIcon(fileName)}
          <span className="text-sm text-slate-300">{fileName}</span>
        </div>
        {isPreviewable && (
          <div className="flex gap-1 bg-slate-800/50 rounded-lg p-1">
            <button
              onClick={() => setPreviewMode('code')}
              className={`px-3 py-1 text-xs rounded-md transition ${previewMode === 'code' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
            >
              <Code2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPreviewMode('preview')}
              className={`px-3 py-1 text-xs rounded-md transition ${previewMode === 'preview' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-hidden">
        {previewMode === 'preview' && language === 'html' ? (
          <iframe srcDoc={content} className="w-full h-full bg-white" sandbox="allow-scripts" />
        ) : (
          <Editor
            height="100%"
            language={language}
            value={content}
            theme="vs-dark"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              padding: { top: 16 },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
            }}
          />
        )}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════
// 🚀 MAIN APP
// ══════════════════════════════════════════════════════════════════════

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>([
    { id: '1', title: 'محادثة جديدة', messages: [], createdAt: new Date(), updatedAt: new Date() }
  ]);
  const [activeConvId, setActiveConvId] = useState<string>('1');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filesCollapsed, setFilesCollapsed] = useState(true);
  const [previewFile, setPreviewFile] = useState<GeneratedFile | null>(null);
  const [selectedModel, setSelectedModel] = useState<'gpt-4.1' | 'deepseek-r1'>('gpt-4.1');
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [connectionError, setConnectionError] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<FileNode[]>([
    { id: 'projects', name: 'المشاريع', type: 'folder', isOpen: true, children: [] }
  ]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  const activeConv = conversations.find(c => c.id === activeConvId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages]);

  // Check backend connection
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const res = await fetch(`${API_BASE}/health`);
        setConnectionError(!res.ok);
      } catch {
        setConnectionError(true);
      }
    };
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  const extractFilesFromResponse = (content: string): GeneratedFile[] => {
    const files: GeneratedFile[] = [];
    const fileRegex = /```(\w+)\s*(?:\n)?(?:\/\/\s*)?(\S+\.\w+)?\n([\s\S]*?)```/g;
    let match;
    
    while ((match = fileRegex.exec(content)) !== null) {
      const [, lang, fileName, code] = match;
      if (fileName) {
        files.push({ name: fileName, type: lang, content: code.trim(), language: lang });
      }
    }
    return files;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;

    for (const file of Array.from(uploadedFiles)) {
      try {
        const content = await file.text();
        setAttachedFiles(prev => [...prev, {
          name: file.name,
          size: file.size,
          content: content.slice(0, 10000)
        }]);
      } catch (err) {
        console.error('Error reading file:', err);
      }
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading || !activeConv) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
      attachedFiles: attachedFiles.length > 0 ? [...attachedFiles] : undefined
    };

    setConversations(prev => prev.map(c => 
      c.id === activeConvId 
        ? { 
            ...c, 
            messages: [...c.messages, userMessage],
            title: c.messages.length === 0 ? input.slice(0, 30) + '...' : c.title,
            updatedAt: new Date()
          }
        : c
    ));

    const currentInput = input;
    const currentFiles = [...attachedFiles];
    setInput('');
    setAttachedFiles([]);
    setIsLoading(true);
    setConnectionError(false);

    try {
      const response = await fetch(`${API_BASE}/v1/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: currentInput,
          model: selectedModel,
          files: currentFiles.map(f => ({ name: f.name, content: f.content }))
        })
      });

      if (!response.ok) throw new Error('API Error');

      const data = await response.json();
      const generatedFiles = extractFilesFromResponse(data.response || '');
      
      if (generatedFiles.length > 0) {
        setFiles(prev => {
          const newFiles = [...prev];
          const projectFolder = newFiles.find(f => f.id === 'projects');
          if (projectFolder && projectFolder.children) {
            generatedFiles.forEach(gf => {
              projectFolder.children!.push({
                id: `file-${Date.now()}-${Math.random()}`,
                name: gf.name,
                type: 'file',
                content: gf.content,
                language: gf.language
              });
            });
          }
          return newFiles;
        });
        setFilesCollapsed(false);
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || 'حدث خطأ',
        model: data.model || selectedModel,
        timestamp: new Date(),
        generatedFiles
      };

      setConversations(prev => prev.map(c => 
        c.id === activeConvId 
          ? { ...c, messages: [...c.messages, assistantMessage], updatedAt: new Date() }
          : c
      ));

    } catch (error) {
      setConnectionError(true);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ خطأ في الاتصال. تأكد من تشغيل Backend:\n```bash\ncd backend && python -m uvicorn main:app --port 8000\n```',
        timestamp: new Date()
      };
      setConversations(prev => prev.map(c => 
        c.id === activeConvId ? { ...c, messages: [...c.messages, errorMessage] } : c
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const createNewConversation = () => {
    const newConv: Conversation = {
      id: Date.now().toString(),
      title: 'محادثة جديدة',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    setConversations(prev => [newConv, ...prev]);
    setActiveConvId(newConv.id);
  };

  const deleteConversation = (id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    if (activeConvId === id && conversations.length > 1) {
      setActiveConvId(conversations.find(c => c.id !== id)?.id || '');
    }
  };

  const handleFileClick = (file: GeneratedFile) => {
    setPreviewFile(file);
    setFilesCollapsed(false);
  };

  const toggleFolder = (id: string) => {
    setFiles(prev => {
      const toggle = (nodes: FileNode[]): FileNode[] => 
        nodes.map(n => n.id === id 
          ? { ...n, isOpen: !n.isOpen }
          : n.type === 'folder' && n.children 
            ? { ...n, children: toggle(n.children) }
            : n
        );
      return toggle(prev);
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-screen bg-[#08080c] text-white flex overflow-hidden">
      <ConversationsSidebar
        conversations={conversations}
        activeId={activeConvId}
        onSelect={setActiveConvId}
        onNew={createNewConversation}
        onDelete={deleteConversation}
        collapsed={sidebarCollapsed}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-14 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-slate-800/50 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 hover:bg-slate-800 rounded-lg transition"
            >
              {sidebarCollapsed ? <PanelLeft className="w-5 h-5 text-slate-400" /> : <PanelLeftClose className="w-5 h-5 text-slate-400" />}
            </button>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white">CometX Platform</h1>
                <p className="text-xs text-slate-500">Sovereign AI by GraTech</p>
              </div>
            </div>

            {/* Connection Status */}
            {connectionError && (
              <div className="flex items-center gap-2 px-3 py-1 bg-red-500/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-400" />
                <span className="text-xs text-red-400">غير متصل</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as any)}
              className="bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-1.5 text-sm text-slate-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="gpt-4.1">🧠 GPT-4.1</option>
              <option value="deepseek-r1">🔬 DeepSeek R1</option>
            </select>
            
            <button
              onClick={() => setFilesCollapsed(!filesCollapsed)}
              className={`p-2 rounded-lg transition ${!filesCollapsed ? 'bg-cyan-500/20 text-cyan-400' : 'hover:bg-slate-800 text-slate-400'}`}
            >
              <FolderTree className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          <FileExplorer
            files={files}
            selectedFile={selectedFileId}
            onSelectFile={(f) => {
              setSelectedFileId(f.id);
              if (f.content) {
                setPreviewFile({ name: f.name, type: f.language || 'text', content: f.content, language: f.language || 'plaintext' });
              }
            }}
            onToggleFolder={toggleFolder}
            collapsed={filesCollapsed}
          />

          <div className="flex-1 flex flex-col min-w-0">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto">
              {activeConv?.messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8">
                  <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30">
                      <Rocket className="w-10 h-10 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">مرحباً بك في CometX v2.0</h2>
                    <p className="text-slate-400 mb-8 max-w-md">
                      منصة ذكاء اصطناعي متكاملة. ارفق ملفات، اكتب كود، أنشئ مشاريع كاملة!
                    </p>
                    
                    <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
                      {[
                        { icon: '📝', text: 'اكتب لي كود Python' },
                        { icon: '📊', text: 'أنشئ ملف Excel' },
                        { icon: '🌐', text: 'صمم صفحة ويب' },
                        { icon: '🤖', text: 'ابنِ تطبيق AI' }
                      ].map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => setInput(item.text)}
                          className="flex items-center gap-3 px-4 py-3 bg-slate-800/40 hover:bg-slate-800/60 border border-slate-700/50 rounded-xl transition text-left"
                        >
                          <span className="text-2xl">{item.icon}</span>
                          <span className="text-sm text-slate-300">{item.text}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/30">
                  {activeConv?.messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} onFileClick={handleFileClick} />
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 p-4 bg-slate-800/20">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-sm text-slate-400">جاري التفكير...</span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-[#0a0a0f]/80 backdrop-blur-xl border-t border-slate-800/50">
              <div className="max-w-4xl mx-auto">
                {/* Attached Files Preview */}
                {attachedFiles.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {attachedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/60 rounded-lg">
                        <Paperclip className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-sm text-slate-300">{file.name}</span>
                        <button onClick={() => removeAttachedFile(idx)} className="p-0.5 hover:bg-slate-700 rounded">
                          <X className="w-3.5 h-3.5 text-slate-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="relative flex items-end gap-2 bg-slate-800/40 border border-slate-700/50 rounded-2xl p-2 focus-within:border-cyan-500/50 transition">
                  {/* File Upload Button */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileUpload}
                    multiple
                    accept=".txt,.py,.js,.ts,.json,.csv,.md,.html,.css,.xml,.yaml,.yml"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 hover:bg-slate-700 rounded-xl transition text-slate-400 hover:text-white"
                    title="إرفاق ملف"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>

                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="اكتب رسالتك... (اضغط Enter للإرسال)"
                    rows={1}
                    className="flex-1 bg-transparent border-none outline-none resize-none text-white placeholder-slate-500 px-3 py-2 max-h-32"
                    style={{ minHeight: '44px' }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={isLoading || (!input.trim() && attachedFiles.length === 0)}
                    className="p-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-lg shadow-cyan-500/20"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Send className="w-5 h-5 text-white" />}
                  </button>
                </div>
                <p className="text-center text-xs text-slate-600 mt-2">
                  CometX AI Platform v2.0 • Built by Suliman Alshammari • GraTech © 2025
                </p>
              </div>
            </div>
          </div>

          {/* Preview Panel */}
          <AnimatePresence>
            {previewFile && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 500, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                className="border-l border-slate-800/50 overflow-hidden"
              >
                <div className="h-full flex flex-col">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/50 bg-[#0a0a0f]">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-slate-400" />
                      <span className="text-sm text-slate-300">معاينة</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          const blob = new Blob([previewFile.content], { type: 'text/plain' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = previewFile.name;
                          a.click();
                        }}
                        className="p-1.5 hover:bg-slate-800 rounded-lg transition"
                      >
                        <Download className="w-4 h-4 text-slate-400" />
                      </button>
                      <button onClick={() => setPreviewFile(null)} className="p-1.5 hover:bg-slate-800 rounded-lg transition">
                        <X className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                  </div>
                  <PreviewPanel content={previewFile.content} language={previewFile.language} fileName={previewFile.name} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
