# ArkTermux 前后台交互 (IPC) 文档

> 版本：1.0.0  
> 更新日期：2024-12

## 1. 概述

ArkTermux 使用 Tauri IPC 机制进行前后端通信。前端通过 `@tauri-apps/api/core` 的 `invoke` 函数调用后端命令，后端通过事件系统向前端推送数据。

### 1.1 通信模式

```
Frontend                           Backend
   │                                  │
   │ ──── invoke("command") ────────► │  请求-响应
   │                                  │
   │ ◄──── listen("event") ───────── │  事件推送
   │                                  │
```

### 1.2 服务层架构

```typescript
// 接口定义
interface ITerminalService {
  initialize(): Promise<void>;
  dispose(): Promise<void>;
  isBackendAvailable(): boolean;
  // ... 业务方法
}

// Mock 实现 (开发/演示)
class MockTerminalService implements ITerminalService { }

// Tauri 实现 (生产)
class TauriTerminalService implements ITerminalService { }
```

---

## 2. IPC 命令定义

### 2.1 生命周期

#### `initialize`

初始化终端服务。

```typescript
// 前端调用
await invoke("initialize");
```

```rust
// 后端实现
#[tauri::command]
async fn initialize(state: State<'_, TerminalManager>) -> Result<(), String> {
    state.init().await
}
```

---

### 2.2 会话管理

#### `get_sessions`

获取所有终端会话列表。

**请求：**
```typescript
const sessions = await invoke<TerminalSession[]>("get_sessions");
```

**响应类型：**
```typescript
interface TerminalSession {
  id: string;
  name: string;
  panes: TerminalPane[];
  isRemote?: boolean;
  remoteHost?: string;
}

interface TerminalPane {
  id: string;
  name: string;
  active?: boolean;
}
```

---

#### `create_session`

创建新的本地终端会话。

**请求：**
```typescript
const session = await invoke<TerminalSession>("create_session", { 
  name: "My Session"  // 可选
});
```

**参数：**
| 名称 | 类型 | 必填 | 描述 |
|------|------|------|------|
| `name` | `string` | 否 | 会话名称，默认自动生成 |

**响应：** `TerminalSession`

---

#### `connect_ssh`

通过 SSH 连接远程主机。

**请求：**
```typescript
const session = await invoke<TerminalSession>("connect_ssh", {
  config: {
    host: "example.com",
    port: "22",
    username: "user",
    authType: "password",
    password: "***"
  }
});
```

**参数类型：**
```typescript
interface SSHConnectionConfig {
  host: string;
  port: string;
  username: string;
  authType: "password" | "key";
  password?: string;
  privateKeyPath?: string;
}
```

---

#### `close_session`

关闭并清理会话。

**请求：**
```typescript
await invoke("close_session", { sessionId: "session-123" });
```

---

#### `rename_session`

重命名会话。

**请求：**
```typescript
await invoke("rename_session", { 
  sessionId: "session-123", 
  name: "New Name" 
});
```

---

### 2.3 窗格管理

#### `create_pane`

在会话中创建新窗格。

**请求：**
```typescript
const paneId = await invoke<string>("create_pane", {
  sessionId: "session-123",
  name: "New Pane"  // 可选
});
```

---

#### `close_pane`

关闭窗格。

**请求：**
```typescript
await invoke("close_pane", {
  sessionId: "session-123",
  paneId: "pane-456"
});
```

---

### 2.4 命令执行

#### `execute_command`

在指定窗格执行命令。

**请求：**
```typescript
const result = await invoke<CommandBlock>("execute_command", {
  sessionId: "session-123",
  paneId: "pane-456",
  command: "ls -la"
});
```

**响应类型：**
```typescript
interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status: "success" | "error" | "running" | "pending";
  timestamp?: string;
  exitCode?: number;
}
```

---

#### `send_input`

向运行中的进程发送输入。

**请求：**
```typescript
await invoke("send_input", {
  sessionId: "session-123",
  paneId: "pane-456",
  input: "y\n"
});
```

---

#### `send_interrupt`

发送中断信号 (Ctrl+C)。

**请求：**
```typescript
await invoke("send_interrupt", {
  sessionId: "session-123",
  paneId: "pane-456"
});
```

---

### 2.5 命令历史

#### `get_command_history`

获取会话的命令历史。

**请求：**
```typescript
const history = await invoke<CommandBlock[]>("get_command_history", {
  sessionId: "session-123"
});
```

---

#### `clear_history`

清除会话历史。

**请求：**
```typescript
await invoke("clear_history", { sessionId: "session-123" });
```

---

#### `search_history`

搜索命令历史。

**请求：**
```typescript
const results = await invoke<CommandBlock[]>("search_history", {
  query: "git"
});
```

---

### 2.6 标签页管理

#### `get_tabs`

获取所有标签页。

**请求：**
```typescript
const tabs = await invoke<TerminalTab[]>("get_tabs");
```

**响应类型：**
```typescript
interface TerminalTab {
  id: string;
  name: string;
}
```

---

#### `create_tab`

创建新标签页。

**请求：**
```typescript
const tab = await invoke<TerminalTab>("create_tab", { name: "Tab 1" });
```

---

#### `close_tab`

关闭标签页。

**请求：**
```typescript
await invoke("close_tab", { tabId: "tab-123" });
```

---

#### `rename_tab`

重命名标签页。

**请求：**
```typescript
await invoke("rename_tab", { tabId: "tab-123", name: "New Name" });
```

---

### 2.7 设置管理

#### `get_settings`

获取终端设置。

**请求：**
```typescript
const settings = await invoke<TerminalSettings>("get_settings");
```

**响应类型：**
```typescript
interface TerminalSettings {
  fontSize: number;
  fontFamily: string;
  cursorStyle: "block" | "underline" | "bar";
  cursorBlink: boolean;
  scrollback: number;
  bellSound: boolean;
  copyOnSelect: boolean;
  wordWrap: boolean;
  ligatures: boolean;
  opacity: number;
}
```

---

#### `update_settings`

更新终端设置。

**请求：**
```typescript
await invoke("update_settings", {
  settings: {
    fontSize: 16,
    cursorBlink: false
  }
});
```

---

### 2.8 Git 集成

#### `get_git_status`

获取指定目录的 Git 状态。

**请求：**
```typescript
const status = await invoke<GitStatus | null>("get_git_status", {
  path: "/home/user/project"  // 可选，默认当前目录
});
```

**响应类型：**
```typescript
interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  modified: string[];
  staged: string[];
  untracked?: string[];
}
```

---

### 2.9 文件系统

#### `get_current_directory`

获取窗格的当前工作目录。

**请求：**
```typescript
const cwd = await invoke<string>("get_current_directory", {
  sessionId: "session-123",
  paneId: "pane-456"
});
```

---

#### `change_directory`

切换工作目录。

**请求：**
```typescript
await invoke("change_directory", {
  sessionId: "session-123",
  paneId: "pane-456",
  path: "/home/user/projects"
});
```

---

## 3. 事件系统

### 3.1 终端输出事件

**事件名：** `terminal:output`

当终端有新输出时推送。

```typescript
import { listen } from "@tauri-apps/api/event";

const unlisten = await listen<TerminalOutputEvent>("terminal:output", (event) => {
  console.log(event.payload);
});

interface TerminalOutputEvent {
  sessionId: string;
  paneId: string;
  data: string;
}
```

---

### 3.2 终端退出事件

**事件名：** `terminal:exit`

当进程退出时推送。

```typescript
const unlisten = await listen<TerminalExitEvent>("terminal:exit", (event) => {
  console.log(`Process exited with code ${event.payload.exitCode}`);
});

interface TerminalExitEvent {
  sessionId: string;
  paneId: string;
  exitCode: number;
}
```

---

### 3.3 会话连接事件

**事件名：** `session:connected`

SSH 连接建立后推送。

```typescript
const unlisten = await listen<SessionConnectedEvent>("session:connected", (event) => {
  if (event.payload.success) {
    console.log("Connected!");
  } else {
    console.error(event.payload.message);
  }
});

interface SessionConnectedEvent {
  sessionId: string;
  success: boolean;
  message?: string;
}
```

---

## 4. 错误处理

### 4.1 错误响应格式

所有 IPC 命令的错误以字符串形式返回：

```typescript
try {
  await invoke("execute_command", { ... });
} catch (error) {
  // error 是字符串类型
  console.error("Command failed:", error);
}
```

### 4.2 常见错误码

| 错误信息 | 描述 |
|----------|------|
| `"Session not found"` | 会话 ID 无效 |
| `"Pane not found"` | 窗格 ID 无效 |
| `"SSH connection failed"` | SSH 连接失败 |
| `"Command execution timeout"` | 命令执行超时 |
| `"Permission denied"` | 权限不足 |
| `"Tauri not available"` | 非 Tauri 环境 |

---

## 5. 类型定义汇总

```typescript
// ============ Session & Pane ============

export interface TerminalPane {
  id: string;
  name: string;
  active?: boolean;
}

export interface TerminalSession {
  id: string;
  name: string;
  panes: TerminalPane[];
  isRemote?: boolean;
  remoteHost?: string;
}

export interface SSHConnectionConfig {
  host: string;
  port: string;
  username: string;
  authType: "password" | "key";
  password?: string;
  privateKeyPath?: string;
}

// ============ Command & Output ============

export type CommandStatus = "success" | "error" | "running" | "pending";

export interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status: CommandStatus;
  timestamp?: string;
  exitCode?: number;
}

// ============ Settings ============

export interface TerminalSettings {
  fontSize: number;
  fontFamily: string;
  cursorStyle: "block" | "underline" | "bar";
  cursorBlink: boolean;
  scrollback: number;
  bellSound: boolean;
  copyOnSelect: boolean;
  wordWrap: boolean;
  ligatures: boolean;
  opacity: number;
}

// ============ Tab ============

export interface TerminalTab {
  id: string;
  name: string;
}

// ============ Git ============

export interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  modified: string[];
  staged: string[];
  untracked?: string[];
}

// ============ Events ============

export interface TerminalOutputEvent {
  sessionId: string;
  paneId: string;
  data: string;
}

export interface TerminalExitEvent {
  sessionId: string;
  paneId: string;
  exitCode: number;
}

export interface SessionConnectedEvent {
  sessionId: string;
  success: boolean;
  message?: string;
}

// ============ Mode ============

export type TerminalMode = "pure" | "workflow" | "debug";
```

---

## 6. 使用示例

### 6.1 初始化服务

```typescript
import { TauriTerminalService } from "@/lib/terminal/tauri-terminal-service";

const service = new TauriTerminalService();
await service.initialize();

if (service.isBackendAvailable()) {
  console.log("Tauri backend connected");
} else {
  console.log("Running in mock mode");
}
```

### 6.2 创建会话并执行命令

```typescript
// 创建会话
const session = await service.createSession("Dev Session");

// 获取默认窗格
const paneId = session.panes[0].id;

// 执行命令
const result = await service.executeCommand(
  session.id,
  paneId,
  "echo 'Hello, World!'"
);

console.log(result.output.join("\n"));
```

### 6.3 监听终端输出

```typescript
// 注册事件监听
const unsubscribe = service.onSessionEvent((event) => {
  if (event.data.type === "output") {
    console.log(`[${event.sessionId}] ${event.data.data}`);
  }
});

// 清理
unsubscribe();
await service.dispose();
```

### 6.4 SSH 连接

```typescript
const sshSession = await service.connectSSH({
  host: "server.example.com",
  port: "22",
  username: "admin",
  authType: "key",
  privateKeyPath: "~/.ssh/id_rsa"
});

console.log(`Connected to ${sshSession.remoteHost}`);
```
