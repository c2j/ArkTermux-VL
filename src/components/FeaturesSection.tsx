import { motion } from "framer-motion";
import { FeatureCard } from "./FeatureCard";
import { Zap, Layers, Terminal, Palette, Shield, Cpu } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "极速渲染",
    description: "基于 xterm.js 的 GPU 加速 WebGL 渲染，实现低于 5ms 的输入延迟和流畅的 60FPS 显示。",
  },
  {
    icon: Layers,
    title: "智能分屏",
    description: "灵活的水平/垂直分割，支持无限窗格嵌套。拖拽调整大小，快捷键秒切焦点。",
  },
  {
    icon: Terminal,
    title: "命令块模式",
    description: "类似 Warp 的交互体验，每条命令独立成块，便于调试追踪和历史回溯。",
  },
  {
    icon: Palette,
    title: "深度定制",
    description: "完全可配置的主题、快捷键和布局。支持 JSON 配置热重载，无需重启。",
  },
  {
    icon: Shield,
    title: "Rust 安全",
    description: "后端采用 Rust + Tauri 构建，内存安全、零崩溃，portable-pty 确保跨平台兼容。",
  },
  {
    icon: Cpu,
    title: "轻量高效",
    description: "原生性能，极低内存占用。告别 Electron 臃肿，享受原生应用的流畅体验。",
  },
];

export const FeaturesSection = () => {
  return (
    <section className="py-24 relative">
      <div className="absolute inset-0 bg-gradient-radial from-accent/5 via-transparent to-transparent opacity-50" />
      
      <div className="container px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            为重度用户<span className="text-primary">精心打造</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            针对每日终端使用超过 4 小时的开发者，解决现有终端的性能瓶颈与交互痛点
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              delay={index * 0.1}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
