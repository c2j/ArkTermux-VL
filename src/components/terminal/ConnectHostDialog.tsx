import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, Key, Lock, Server, User, Wifi, History, Star, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SavedHost {
  id: string;
  name: string;
  host: string;
  port: string;
  username: string;
  authType: "password" | "key";
  favorite?: boolean;
}

interface ConnectHostDialogProps {
  onConnect: (config: {
    host: string;
    port: string;
    username: string;
    authType: "password" | "key";
    password?: string;
    keyPath?: string;
  }) => void;
  trigger?: React.ReactNode;
}

const mockSavedHosts: SavedHost[] = [
  { id: "1", name: "Production Server", host: "prod.example.com", port: "22", username: "admin", authType: "key", favorite: true },
  { id: "2", name: "Dev Server", host: "dev.example.com", port: "22", username: "developer", authType: "password" },
  { id: "3", name: "AWS EC2", host: "ec2-xxx.compute.amazonaws.com", port: "22", username: "ec2-user", authType: "key" },
];

const mockRecentHosts: SavedHost[] = [
  { id: "r1", name: "dev.example.com", host: "dev.example.com", port: "22", username: "developer", authType: "password" },
  { id: "r2", name: "192.168.1.100", host: "192.168.1.100", port: "22", username: "root", authType: "password" },
];

export const ConnectHostDialog = ({ onConnect, trigger }: ConnectHostDialogProps) => {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState("");
  const [port, setPort] = useState("22");
  const [username, setUsername] = useState("");
  const [authType, setAuthType] = useState<"password" | "key">("password");
  const [password, setPassword] = useState("");
  const [keyPath, setKeyPath] = useState("~/.ssh/id_rsa");
  const [savedHosts] = useState<SavedHost[]>(mockSavedHosts);
  const [recentHosts] = useState<SavedHost[]>(mockRecentHosts);

  const handleConnect = () => {
    onConnect({
      host,
      port,
      username,
      authType,
      password: authType === "password" ? password : undefined,
      keyPath: authType === "key" ? keyPath : undefined,
    });
    setOpen(false);
  };

  const handleQuickConnect = (savedHost: SavedHost) => {
    setHost(savedHost.host);
    setPort(savedHost.port);
    setUsername(savedHost.username);
    setAuthType(savedHost.authType);
  };

  const fillAndConnect = (savedHost: SavedHost) => {
    onConnect({
      host: savedHost.host,
      port: savedHost.port,
      username: savedHost.username,
      authType: savedHost.authType,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <Globe className="w-4 h-4" />
            Connect
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Server className="w-5 h-5 text-primary" />
            Connect to Remote Host
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="new" className="mt-4">
          <TabsList className="grid w-full grid-cols-3 bg-secondary/50">
            <TabsTrigger value="new" className="gap-2 text-xs">
              <Plus className="w-3.5 h-3.5" />
              New Connection
            </TabsTrigger>
            <TabsTrigger value="saved" className="gap-2 text-xs">
              <Star className="w-3.5 h-3.5" />
              Saved Hosts
            </TabsTrigger>
            <TabsTrigger value="recent" className="gap-2 text-xs">
              <History className="w-3.5 h-3.5" />
              Recent
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="mt-4 space-y-4">
            {/* Host & Port */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-2">
                <Label htmlFor="host" className="text-xs text-muted-foreground">
                  Host
                </Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="host"
                    placeholder="hostname or IP address"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    className="pl-10 bg-secondary/50 border-border font-mono text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="port" className="text-xs text-muted-foreground">
                  Port
                </Label>
                <Input
                  id="port"
                  placeholder="22"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  className="bg-secondary/50 border-border font-mono text-sm"
                />
              </div>
            </div>

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-xs text-muted-foreground">
                Username
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="username"
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 bg-secondary/50 border-border font-mono text-sm"
                />
              </div>
            </div>

            {/* Auth Type */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Authentication</Label>
              <Select value={authType} onValueChange={(v: "password" | "key") => setAuthType(v)}>
                <SelectTrigger className="bg-secondary/50 border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="password">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      Password
                    </div>
                  </SelectItem>
                  <SelectItem value="key">
                    <div className="flex items-center gap-2">
                      <Key className="w-4 h-4" />
                      SSH Key
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Password or Key Path */}
            {authType === "password" ? (
              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs text-muted-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-secondary/50 border-border font-mono text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="keyPath" className="text-xs text-muted-foreground">
                  Private Key Path
                </Label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="keyPath"
                    placeholder="~/.ssh/id_rsa"
                    value={keyPath}
                    onChange={(e) => setKeyPath(e.target.value)}
                    className="pl-10 bg-secondary/50 border-border font-mono text-sm"
                  />
                </div>
              </div>
            )}

            {/* Connect Button */}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleConnect}
                disabled={!host || !username}
                className="gap-2"
              >
                <Wifi className="w-4 h-4" />
                Connect
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="saved" className="mt-4">
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {savedHosts.map((savedHost) => (
                <div
                  key={savedHost.id}
                  className={cn(
                    "flex items-center justify-between p-3 rounded-lg",
                    "bg-secondary/30 hover:bg-secondary/50 transition-colors",
                    "border border-border/50 cursor-pointer group"
                  )}
                  onClick={() => handleQuickConnect(savedHost)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-primary/20 flex items-center justify-center">
                      <Server className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{savedHost.name}</span>
                        {savedHost.favorite && (
                          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {savedHost.username}@{savedHost.host}:{savedHost.port}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground px-2 py-0.5 rounded bg-secondary">
                      {savedHost.authType === "key" ? "SSH Key" : "Password"}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        fillAndConnect(savedHost);
                      }}
                    >
                      <Wifi className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="recent" className="mt-4">
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {recentHosts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No recent connections</p>
                </div>
              ) : (
                recentHosts.map((recentHost) => (
                  <div
                    key={recentHost.id}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg",
                      "bg-secondary/30 hover:bg-secondary/50 transition-colors",
                      "border border-border/50 cursor-pointer"
                    )}
                    onClick={() => fillAndConnect(recentHost)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
                        <Globe className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="font-mono text-sm text-foreground">
                        {recentHost.username}@{recentHost.host}
                      </div>
                    </div>
                    <Wifi className="w-4 h-4 text-muted-foreground" />
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
