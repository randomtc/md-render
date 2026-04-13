import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(function (_a) {
    var command = _a.command;
    return ({
        plugins: [react()],
        // 开发环境使用根路径，避免本地访问必须带仓库子路径
        base: command === 'build' ? '/md-render/' : '/',
    });
});
