# ArkTermux 设计文档

> 版本：1.0.0  
> 更新日期：2024-12

## 1. 系统架构

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        ArkTermux                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   Frontend (React)                   │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │              UI Components                     │  │   │
│  │  │  TerminalApp / XTermPane / Sidebar / Dialog   │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │           Terminal Service Layer              │  │   │
│  │  │  ITerminalService (Interface)                 │  │   │
│  │  │    ├── MockTerminalService (开发/演示)        │  │   │
│  │  │    └── TauriTerminalService (生产)            │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │              xterm.js                         │  │   │
│  │  │  终端模拟器渲染引擎                            │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
│                            │                                │
│                      Tauri IPC                              │
│                            │                                │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 Backend (Rust/Tauri)                 │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │              Terminal Manager                  │  │   │
│  │  │  Session / Pane / PTY 管理                    │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │              SSH Client                        │  │   │
│  │  │  远程连接管理                                  │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  │  ┌───────────────────────────────────────────────┐  │   │
│  │  │              Storage                           │  │   │
│  │  │  配置/会话持久化                               │  │   │
│  │  └───────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 前端框架 | React | 18.3+ |
| 构建工具 | Vite | 5.x |
| 样式方案 | Tailwind CSS | 3.x |
| 终端引擎 | xterm.js | 6.0 |
| UI 组件 | Shadcn/ui | - |
| 桌面框架 | Tauri | 2.x |
| 后端语言 | Rust | 1.75+ |

---

## 2. 前端设计

### 2.1 目录结构

```
src/
├── components/
│   ├── terminal/           # 终端相关组件
│   │   ├── TerminalApp.tsx       # 主应用组件
│   │   ├── XTerminal.tsx         # xterm.js 封装
│   │   ├── XTermPane.tsx         # 单终端窗格
│   │   ├── XTermSplitPane.tsx    # 分屏容器
│   │   ├── TerminalSidebar.tsx   # 会话侧边栏
│   │   ├── TerminalSettings.tsx  # 设置对话框
│   │   ├── TerminalSearchBar.tsx # 搜索栏
│   │   ├── MinimalTabBar.tsx     # 标签栏
│   │   ├── ThemeSwitcher.tsx     # 主题切换器
│   │   ├── DebugSidePanel.tsx    # Git 状态面板
│   │   ├── SavedSessionsDialog.tsx # 会话保存/加载
│   │   └── terminalThemes.ts     # 主题定义
│   └── ui/                 # 通用 UI 组件 (Shadcn)
├── lib/
│   └── terminal/           # 终端服务层
│       ├── types.ts              # 类型定义
│       ├── terminal-service.ts   # 服务接口
│       ├── mock-terminal-service.ts  # Mock 实现
│       ├── tauri-terminal-service.ts # Tauri 实现
│       └── mock-data.ts          # 模拟数据
├── hooks/                  # 自定义 Hooks
├── contexts/               # React Context
└── pages/                  # 页面组件
```

### 2.2 核心组件

#### 2.2.1 TerminalApp

主应用容器，管理全局状态和布局。

```typescript
interface TerminalAppState {
  mode: "single" | "split" | "quad";  // 布局模式
  tabs: Tab[];                         // 标签页列表
  activeTabId: string;                 // 活动标签
  currentTheme: TerminalTheme;         // 当前主题
  sidebarVisible: boolean;             // 侧边栏可见
  sidePanelVisible: boolean;           // Git 面板可见
  terminalSettings: TerminalSettingsData;  // 终端设置
  broadcastInput: string;              // 广播输入
}
```

#### 2.2.2 XTermPane

单个终端窗格组件，封装 xterm.js 实例。

```typescript
interface XTermPaneRef {
  executeCommand: (command: string) => void;
  focus: () => void;
}

interface XTermPaneProps {
  id: string;
  theme?: TerminalTheme;
  isActive?: boolean;
  fontSize?: number;
  fontFamily?: string;
  cursorStyle?: "block" | "underline" | "bar";
  cursorBlink?: boolean;
  cwd?: string;
  onCommand?: (command: string) => void;
}
```

#### 2.2.3 XTermSplitPane

分屏容器，支持水平、垂直和四分屏布局。

```typescript
interface XTermSplitPaneRef {
  broadcastCommand: (command: string) => void;
}

interface XTermSplitPaneProps {
  layout: "horizontal" | "vertical" | "quad";
  panes: SplitPaneData[];
  activePaneId: string;
  onPaneFocus: (paneId: string) => void;
  theme?: TerminalTheme;
}
```

### 2.3 主题系统

主题采用统一的颜色规范，支持 10+ 预设主题：

```typescript
interface TerminalTheme {
  id: string;
  name: string;
  background: string;      // 背景色
  foreground: string;      // 前景色
  cursor: string;          // 光标色
  selection: string;       // 选中色
  // ANSI 颜色
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  // 亮色系列
  brightBlack: string;
  brightRed: string;
  // ... 更多亮色
}
```

**预设主题列表：**
- Ark Dark (默认)
- Dracula
- Monokai
- Solarized Dark/Light
- Nord
- Tokyo Night
- Gruvbox Dark
- One Dark
- Catppuccin Mocha

### 2.4 状态管理

采用 React 组件内状态 + Props 传递方式，关键状态：

| 状态 | 类型 | 描述 |
|------|------|------|
| `mode` | `TerminalMode` | 当前布局模式 |
| `tabs` | `Tab[]` | 标签页列表 |
| `sessions` | `Session[]` | 会话列表 |
| `currentTheme` | `TerminalTheme` | 当前主题 |
| `terminalSettings` | `TerminalSettingsData` | 终端设置 |

### 2.5 会话持久化

使用 localStorage 存储已保存的会话：

```typescript
interface SavedSession {
  id: string;
  name: string;
  tabs: SavedTab[];
  createdAt: number;
  updatedAt: number;
}

interface SavedTab {
  id: string;
  name: string;
  mode: "single" | "split" | "quad";
  cwd?: string;
}

// 存储键
const STORAGE_KEY = "arktermux-saved-sessions";
```

---

## 3. 后端设计

### 3.1 Rust 模块结构

```
src-tauri/
├── src/
│   ├── main.rs              # 入口
│   ├── lib.rs               # 库定义
│   ├── commands/            # IPC 命令
│   │   ├── mod.rs
│   │   ├── session.rs       # 会话管理
│   │   ├── terminal.rs      # 终端操作
│   │   └── settings.rs      # 设置管理
│   ├── terminal/            # 终端核心
│   │   ├── mod.rs
│   │   ├── manager.rs       # 终端管理器
│   │   ├── pty.rs           # PTY 处理
│   │   └── ssh.rs           # SSH 客户端
│   └── storage/             # 持久化
│       ├── mod.rs
│       └── config.rs        # 配置存储
└── Cargo.toml
```

### 3.2 终端管理器

```rust
pub struct TerminalManager {
    sessions: HashMap<String, Session>,
    event_sender: Sender<TerminalEvent>,
}

pub struct Session {
    id: String,
    name: String,
    panes: HashMap<String, Pane>,
    is_remote: bool,
    ssh_config: Option<SSHConfig>,
}

pub struct Pane {
    id: String,
    name: String,
    pty: Box<dyn PtyProcess>,
    history: Vec<CommandBlock>,
}
```

---

## 4. 数据流

### 4.1 命令执行流程

```
用户输入命令
    │
    ▼
XTermPane.handleData()
    │
    ▼
processCommand()
    │
    ├──► Mock Mode: getMockCommandResponse()
    │         │
    │         ▼
    │    返回模拟输出
    │
    └──► Tauri Mode: invoke("execute_command")
              │
              ▼
         Rust 后端执行
              │
              ▼
         PTY 输出
              │
              ▼
         event: terminal:output
              │
              ▼
         XTermPane 显示输出
```

### 4.2 广播命令流程

```
用户在广播输入框输入
    │
    ▼
handleBroadcast()
    │
    ├──► single mode: singlePaneRef.executeCommand()
    │
    └──► split/quad mode: splitPaneRef.broadcastCommand()
              │
              ▼
         遍历所有 paneRefs
              │
              ▼
         每个 pane 执行 executeCommand()
```

---

## 5. 兼容性设计

### 5.1 浏览器兼容 (Chrome 86+)

避免使用的 CSS/JS 特性：

| 特性 | 替代方案 |
|------|----------|
| `inset: 0` | `top: 0; left: 0; right: 0; bottom: 0` |
| `:has()` 选择器 | JavaScript 条件渲染 |
| `@layer` | 传统 CSS 优先级 |
| `Object.hasOwn()` | `Object.prototype.hasOwnProperty.call()` |

### 5.2 响应式设计

- 最小支持宽度：768px
- 侧边栏可折叠
- 分屏比例可拖拽调整

---

## 6. 安全设计

### 6.1 前端安全

- 不在前端存储敏感凭据
- XSS 防护：React 自动转义
- 用户输入验证

### 6.2 后端安全

- SSH 密钥文件权限检查
- 密码加密存储
- 安全的 IPC 通信

---

## 7. 扩展性设计

### 7.1 服务抽象

通过 `ITerminalService` 接口抽象终端服务，便于扩展：

```typescript
interface ITerminalService {
  initialize(): Promise<void>;
  dispose(): Promise<void>;
  isBackendAvailable(): boolean;
  
  // Session
  getSessions(): Promise<TerminalSession[]>;
  createSession(name?: string): Promise<TerminalSession>;
  connectSSH(config: SSHConnectionConfig): Promise<TerminalSession>;
  
  // Command
  executeCommand(sessionId: string, paneId: string, command: string): Promise<CommandBlock>;
  
  // ... 更多方法
}
```

### 7.2 主题扩展

主题作为配置对象，支持：
- 导入外部主题 JSON
- 自定义主题编辑器（规划中）
- 主题市场（规划中）

### 7.3 插件系统（规划中）

未来支持插件扩展：
- 自定义命令
- UI 扩展点
- 外部服务集成
