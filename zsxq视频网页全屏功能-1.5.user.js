// ==UserScript==
// @name         zsxq视频网页全屏功能 1.5
// @namespace    http://tampermonkey.net/
// @version      1.5
// @description  在知识星球网页版中为视频播放器添加全屏按钮，修复切换tab后控制条消失问题
// @author       hhhfish
// @match        https://wx.zsxq.com/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ================== 常量定义 ==================
    const FIRST_TIME_NOTICE_KEY = 'zsxq_first_time_notice_shown';
    const STORAGE_KEY = 'zsxq_fullscreen_button_position';
    const MEMORY_ENABLED_KEY = 'zsxq_fullscreen_memory_enabled';
    const VIDEO_PROGRESS_MEMORY_ENABLED_KEY = 'zsxq_video_progress_memory_enabled';
    const LOG_ENABLED_KEY = 'zsxqLogEnabled';

    // 日志控制 - 从localStorage读取初始状态（默认关闭）
    let isZsxqLogEnabled = localStorage.getItem(LOG_ENABLED_KEY) === 'true';

    function toggleZsxqLog(enable) {
        isZsxqLogEnabled = Boolean(enable);
        localStorage.setItem(LOG_ENABLED_KEY, isZsxqLogEnabled.toString());
        console.log(`[zsxq] 日志输出已${isZsxqLogEnabled ? '开启' : '关闭'}`);
    }

    window.toggleZsxqLog = toggleZsxqLog;

    function zsxqLog(...args) {
        if (isZsxqLogEnabled) {
            console.log('[zsxq]', ...args);
        }
    }

    // 打印使用说明
    console.log(`
=== zsxq视频网页全屏功能使用说明 ===
版本: 1.5

【基本功能】
• 点击"全屏"按钮可进入/退出网页全屏模式
• 按ESC键可退出全屏模式
• 空格键可播放/暂停视频

【按钮操作】
• 初始位置：屏幕右上角
• 左键拖拽：移动全屏按钮位置
• 右键点击：打开上下文菜单
• 双击：无特殊操作（避免误触）

【上下文菜单功能】
• 记忆位置：启用/禁用按钮位置记忆功能
  - 启用后：刷新页面会保持按钮位置
  - 禁用后：刷新页面按钮回到默认位置（右上角）
• 记忆视频进度：启用/禁用视频播放进度记忆功能
  - 启用后：自动保存并恢复视频播放进度
  - 禁用后：不保存视频播放进度
• 日志输出：启用/禁用详细日志输出

【键盘快捷键】
• 方向键左右：
  - 短按：快进/快退5秒
  - 长按（300ms以上）：3倍速播放
  - 松开：恢复正常速度
• 方向键上下：
  - 调整音量（每次±10%）

【重要提示】
• 按钮位置记忆功能默认处于关闭状态！
• 视频进度记忆功能默认处于关闭状态！
• 如需启用记忆功能，请右键点击按钮并选择相应选项
• 该工具仅供学习使用
• 全屏模式下视频容器会覆盖整个视窗
• 拖拽按钮时点击不会触发全屏功能

【日志控制】
• 在控制台输入 toggleZsxqLog(1) 启用详细日志
• 在控制台输入 toggleZsxqLog(0) 禁用详细日志
• 或通过右键菜单直接控制

【致谢】
• 脚本作者：hhhfish
• 不愿透漏姓名的小伙伴提供修改建议
==================================`);

    // ================== 首次使用提示对话框 ==================
    function saveFirstTimeNoticeStatus() {
        try {
            localStorage.setItem(FIRST_TIME_NOTICE_KEY, 'true');
        } catch (e) {
            console.warn('Failed to save first time notice status:', e);
        }
    }

    function hasShownFirstTimeNotice() {
        try {
            return localStorage.getItem(FIRST_TIME_NOTICE_KEY) === 'true';
        } catch (e) {
            console.warn('Failed to check first time notice status:', e);
            return false;
        }
    }

    function showFirstTimeNotice() {
        if (hasShownFirstTimeNotice()) {
            return;
        }

        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            z-index: 99999;
            display: flex;
            justify-content: center;
            align-items: center;
        `;

        const dialog = document.createElement('div');
        dialog.style.cssText = `
            background: white;
            border-radius: 8px;
            padding: 20px;
            max-width: 600px;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;

        const title = document.createElement('h3');
        title.textContent = 'zsxq视频网页全屏功能使用指南';
        title.style.cssText = `
            margin-top: 0;
            color: #333;
            border-bottom: 1px solid #eee;
            padding-bottom: 10px;
        `;

        const content = document.createElement('div');
        content.innerHTML = `
            <p><strong>【基本功能】</strong></p>
            <ul>
                <li>点击"全屏"按钮可进入/退出网页全屏模式</li>
                <li>按ESC键可退出全屏模式</li>
                <li>空格键可播放/暂停视频</li>
            </ul>

            <p><strong>【按钮操作】</strong></p>
            <ul>
                <li>左键拖拽：移动全屏按钮位置</li>
                <li>右键点击：打开上下文菜单</li>
                <li>双击：无特殊操作（避免误触）</li>
            </ul>

            <p><strong>【上下文菜单功能】</strong></p>
            <ul>
                <li>记忆位置：启用/禁用按钮位置记忆功能
                    <ul style="margin-top: 8px; margin-bottom: 8px;">
                        <li>启用后：刷新页面会保持按钮位置</li>
                        <li>禁用后：刷新页面按钮回到默认位置（右上角）</li>
                    </ul>
                </li>
                <li>记忆视频进度：启用/禁用视频播放进度记忆功能
                    <ul style="margin-top: 8px; margin-bottom: 8px;">
                        <li>启用后：自动保存并恢复视频播放进度</li>
                        <li>禁用后：不保存视频播放进度</li>
                    </ul>
                </li>
                <li>日志输出：启用/禁用详细日志输出</li>
            </ul>

            <p><strong>【键盘快捷键】</strong></p>
            <ul>
                <li>方向键左右：
                    <ul style="margin-top: 8px; margin-bottom: 8px;">
                        <li>短按：快进/快退5秒</li>
                        <li>长按（300ms以上）：3倍速播放</li>
                        <li>松开：恢复正常速度</li>
                    </ul>
                </li>
                <li>方向键上下：
                    <ul style="margin-top: 8px; margin-bottom: 8px;">
                        <li>调整音量（每次±10%）</li>
                    </ul>
                </li>
            </ul>

            <p><strong>【重要提示】</strong></p>
            <ul>
                <li>按钮位置记忆功能默认处于关闭状态！</li>
                <li>视频进度记忆功能默认处于关闭状态！</li>
                <li>如需启用记忆功能，请右键点击按钮并选择相应选项</li>
                <li>该工具仅供学习使用</li>
            </ul>
        `;
        content.style.cssText = `
            font-size: 14px;
            line-height: 1.6;
            color: #555;
        `;

        const closeButton = document.createElement('button');
        closeButton.textContent = '我知道了';
        closeButton.style.cssText = `
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 14px;
            margin-top: 15px;
            float: right;
        `;

        closeButton.addEventListener('click', () => {
            saveFirstTimeNoticeStatus();
            overlay.remove();
        });

        dialog.appendChild(title);
        dialog.appendChild(content);
        dialog.appendChild(closeButton);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                saveFirstTimeNoticeStatus();
                overlay.remove();
            }
        });
    }

    // ================== 工具函数 ==================
    function throttle(func, limit) {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // ================== Toast 提示模块 ==================
    class ToastManager {
        constructor() {
            this.currentToast = null;
            this.toastTimeout = null;
        }

        showToast(message, duration = 2000) {
            if (this.currentToast) {
                this.currentToast.remove();
            }
            if (this.toastTimeout) {
                clearTimeout(this.toastTimeout);
            }

            const toast = document.createElement('div');
            toast.className = 'video-toast';
            toast.textContent = message;
            document.body.appendChild(toast);
            this.currentToast = toast;

            toast.offsetHeight;
            toast.classList.add('show');

            this.toastTimeout = setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => {
                    toast.remove();
                    this.currentToast = null;
                }, 300);
            }, duration);
        }
    }

    // ================== 页面可见性修复模块 ==================
    class VisibilityFixController {
        constructor(toastManager) {
            this.toastManager = toastManager;
            this.fixAttempts = 0;
            this.isFixing = false;
            this.observer = null;
            this.fixTimeout = null;
            this._destroyed = false;
        }

        setup() {
            // 页面可见性变化监听
            document.addEventListener('visibilitychange', () => {
                if (this._destroyed) return;
                if (document.visibilityState === 'visible') {
                    zsxqLog('[zsxq] 页面变为可见，检查并修复视频控制条');
                    clearTimeout(this.fixTimeout);
                    this.fixTimeout = setTimeout(() => {
                        this.fixVideoControls();
                    }, 300);
                }
            });

            // 设置MutationObserver监听视频容器变化
            this.setupMutationObserver();
        }

        setupMutationObserver() {
            const videoContainer = document.querySelector('.video-container');
            if (!videoContainer) {
                // 如果还没找到，稍后再试
                setTimeout(() => this.setupMutationObserver(), 1000);
                return;
            }

            if (this.observer) {
                this.observer.disconnect();
            }

            this.observer = new MutationObserver((mutations) => {
                if (this._destroyed) return;
                let needFix = false;

                for (const mutation of mutations) {
                    // 检查是否有控制条相关的元素被移除
                    if (mutation.type === 'childList') {
                        for (const node of mutation.removedNodes) {
                            if (node.nodeType === 1) {
                                const className = node.className || '';
                                if (typeof className === 'string' &&
                                    (className.includes('controls') ||
                                     className.includes('control') ||
                                     className.includes('progress'))) {
                                    needFix = true;
                                    break;
                                }
                            }
                        }
                    }
                    if (needFix) break;
                }

                if (needFix) {
                    zsxqLog('[zsxq] 检测到控制条被移除，尝试修复');
                    clearTimeout(this.fixTimeout);
                    this.fixTimeout = setTimeout(() => {
                        this.fixVideoControls();
                    }, 150);
                }
            });

            this.observer.observe(videoContainer, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class']
            });

            zsxqLog('[zsxq] MutationObserver已启动');
        }

        fixVideoControls() {
            if (this.isFixing || this._destroyed) return;
            this.isFixing = true;

            try {
                const videoContainer = document.querySelector('.video-container');
                if (!videoContainer) {
                    this.isFixing = false;
                    return;
                }

                const videoElement = videoContainer.querySelector('video');
                if (!videoElement) {
                    this.isFixing = false;
                    return;
                }

                // 检查控制条是否真的消失了
                const controlsExist = videoContainer.querySelector('[class*="controls"]') ||
                                     videoContainer.querySelector('[class*="progress"]') ||
                                     videoContainer.querySelector('.vjs-control-bar');

                if (controlsExist) {
                    zsxqLog('[zsxq] 控制条存在，无需修复');
                    this.isFixing = false;
                    return;
                }

                zsxqLog('[zsxq] 开始修复控制条');

                // 方案1: 重新设置controls属性
                if (videoElement.hasAttribute('controls')) {
                    videoElement.removeAttribute('controls');
                    requestAnimationFrame(() => {
                        if (!this._destroyed) {
                            videoElement.setAttribute('controls', '');
                            zsxqLog('[zsxq] 已重新设置controls属性');
                        }
                    });
                }

                // 方案2: 触发窗口resize
                if (typeof window.dispatchEvent === 'function') {
                    requestAnimationFrame(() => {
                        window.dispatchEvent(new Event('resize'));
                        zsxqLog('[zsxq] 已触发resize事件');
                    });
                }

                // 方案3: 强制重绘视频容器
                const originalDisplay = videoContainer.style.display;
                if (originalDisplay !== 'none') {
                    videoContainer.style.display = 'none';
                    requestAnimationFrame(() => {
                        if (!this._destroyed) {
                            videoContainer.style.display = originalDisplay || '';
                            zsxqLog('[zsxq] 已触发容器重绘');
                        }
                    });
                }

                // 方案4: 模拟鼠标交互事件
                setTimeout(() => {
                    if (this._destroyed) return;
                    const events = ['mouseenter', 'mousemove'];
                    events.forEach(eventType => {
                        try {
                            const event = new MouseEvent(eventType, {
                                view: window,
                                bubbles: true,
                                cancelable: true,
                                clientX: window.innerWidth / 2,
                                clientY: window.innerHeight / 2
                            });
                            videoContainer.dispatchEvent(event);
                        } catch (e) {
                            // 忽略事件错误
                        }
                    });
                    zsxqLog('[zsxq] 已模拟交互事件');
                }, 100);

                // 方案5: 如果视频在播放，短暂暂停再播放
                if (!videoElement.paused) {
                    setTimeout(() => {
                        if (this._destroyed) return;
                        try {
                            videoElement.pause();
                            setTimeout(() => {
                                if (this._destroyed) return;
                                videoElement.play().catch(() => {});
                                zsxqLog('[zsxq] 已重新触发播放');
                            }, 50);
                        } catch (e) {
                            // 忽略错误
                        }
                    }, 200);
                }

                this.fixAttempts++;
                zsxqLog(`[zsxq] 控制条修复完成 #${this.fixAttempts}`);

            } catch (error) {
                zsxqLog('[zsxq] 修复控制条时出错:', error);
            } finally {
                setTimeout(() => {
                    this.isFixing = false;
                }, 500);
            }
        }

        destroy() {
            this._destroyed = true;
            if (this.observer) {
                this.observer.disconnect();
                this.observer = null;
            }
            clearTimeout(this.fixTimeout);
            zsxqLog('[zsxq] VisibilityFixController已销毁');
        }
    }

    // ================== 全屏控制模块 ==================
    class FullScreenController {
        constructor(toastManager) {
            this.toastManager = toastManager;
            this.originalBodyOverflow = document.body.style.overflow;
            this.videoProgressKeyPrefix = 'zsxq_video_progress_';
        }

        getVideoId() {
            return window.location.href.split('?')[0];
        }

        saveVideoProgress(currentTime, duration) {
            if (duration <= 0) return;

            const videoId = this.getVideoId();
            const progressKey = this.videoProgressKeyPrefix + videoId;

            try {
                localStorage.setItem(progressKey, JSON.stringify({
                    currentTime: currentTime,
                    duration: duration,
                    savedAt: Date.now()
                }));
            } catch (e) {
                console.warn('Failed to save video progress:', e);
            }
        }

        restoreVideoProgress(videoElement) {
            const videoId = this.getVideoId();
            const progressKey = this.videoProgressKeyPrefix + videoId;

            try {
                const savedProgress = localStorage.getItem(progressKey);
                if (savedProgress) {
                    const progress = JSON.parse(savedProgress);
                    if (progress.duration > 0 &&
                        Math.abs(progress.duration - videoElement.duration) < 5 &&
                        progress.currentTime > 0 &&
                        progress.currentTime < progress.duration) {
                        videoElement.currentTime = progress.currentTime;
                        return true;
                    }
                }
            } catch (e) {
                console.warn('Failed to restore video progress:', e);
            }
            return false;
        }

        enterPseudoFullScreen(videoContainer) {
            videoContainer._originalStyles = {
                position: videoContainer.style.position,
                top: videoContainer.style.top,
                left: videoContainer.style.left,
                width: videoContainer.style.width,
                height: videoContainer.style.height,
                backgroundColor: videoContainer.style.backgroundColor,
                zIndex: videoContainer.style.zIndex,
                overflow: videoContainer.style.overflow
            };

            videoContainer._processingElement = videoContainer.querySelector('.processing');
            if (videoContainer._processingElement) {
                videoContainer._processingElement._originalStyles = {
                    width: videoContainer._processingElement.style.width,
                    height: videoContainer._processingElement.style.height
                };
                videoContainer._processingElement.remove();
            }

            Object.assign(videoContainer.style, {
                position: 'fixed',
                top: '0',
                left: '0',
                right: '0',
                bottom: '0',
                width: '100vw',
                height: '100vh',
                backgroundColor: 'black',
                zIndex: '9998',
                overflow: 'hidden'
            });

            if (videoContainer._processingElement) {
                videoContainer._processingElement.style.setProperty('width', '100%', 'important');
                videoContainer._processingElement.style.setProperty('height', '100%', 'important');
                videoContainer.appendChild(videoContainer._processingElement);
            }

            document.body.style.overflow = 'hidden';
            videoContainer._isPseudoFullScreen = true;
        }

        exitPseudoFullScreen(videoContainer) {
            if (!videoContainer._originalStyles) return;

            Object.assign(videoContainer.style, videoContainer._originalStyles);
            delete videoContainer._originalStyles;

            if (videoContainer._processingElement) {
                Object.assign(videoContainer._processingElement.style, videoContainer._processingElement._originalStyles);
                videoContainer.appendChild(videoContainer._processingElement);
                delete videoContainer._processingElement._originalStyles;
            }

            document.body.style.overflow = this.originalBodyOverflow;
            videoContainer._isPseudoFullScreen = false;
        }
    }

    // ================== 按钮拖拽与定位管理 ==================
    class ButtonManager {
        constructor(button, toastManager) {
            this.button = button;
            this.toastManager = toastManager;
            this.isDragging = false;
            this.offsetX = 0;
            this.offsetY = 0;
            this.dragEndXRatio = null;
            this.dragEndYRatio = null;
            this.contextMenu = null;
            this.memoryEnabled = this.loadMemoryEnabledFromStorage();
            this.videoProgressMemoryEnabled = this.loadVideoProgressMemoryEnabledFromStorage();

            this.loadPositionFromStorage();
            this.initDrag();
            this.initResize();
            this.initContextMenu();
        }

        loadMemoryEnabledFromStorage() {
            try {
                const saved = localStorage.getItem(MEMORY_ENABLED_KEY);
                return saved === 'true';
            } catch (e) {
                console.warn('Failed to load memory enabled state:', e);
                return false;
            }
        }

        saveMemoryEnabledToStorage(enabled) {
            try {
                localStorage.setItem(MEMORY_ENABLED_KEY, String(enabled));
            } catch (e) {
                console.warn('Failed to save memory enabled state:', e);
            }
        }

        loadVideoProgressMemoryEnabledFromStorage() {
            try {
                const saved = localStorage.getItem(VIDEO_PROGRESS_MEMORY_ENABLED_KEY);
                return saved === 'true';
            } catch (e) {
                console.warn('Failed to load video progress memory enabled state:', e);
                return false;
            }
        }

        saveVideoProgressMemoryEnabledToStorage(enabled) {
            try {
                localStorage.setItem(VIDEO_PROGRESS_MEMORY_ENABLED_KEY, String(enabled));
            } catch (e) {
                console.warn('Failed to save video progress memory enabled state:', e);
            }
        }

        loadPositionFromStorage() {
            if (!this.memoryEnabled) {
                this.dragEndXRatio = null;
                this.dragEndYRatio = null;
                return;
            }

            try {
                const savedPosition = localStorage.getItem(STORAGE_KEY);
                if (savedPosition) {
                    const position = JSON.parse(savedPosition);
                    this.dragEndXRatio = position.xRatio;
                    this.dragEndYRatio = position.yRatio;
                    const newLeft = this.dragEndXRatio * window.innerWidth;
                    const newTop = this.dragEndYRatio * window.innerHeight;
                    const maxWidth = window.innerWidth - this.button.offsetWidth;
                    const maxHeight = window.innerHeight - this.button.offsetHeight;
                    const clampedLeft = Math.max(0, Math.min(newLeft, maxWidth));
                    const clampedTop = Math.max(0, Math.min(newTop, maxHeight));
                    this.updatePosition(clampedLeft, clampedTop);
                }
            } catch (e) {
                console.warn('Failed to load button position from localStorage:', e);
                this.dragEndXRatio = null;
                this.dragEndYRatio = null;
            }
        }

        savePositionToStorage(xRatio, yRatio) {
            if (!this.memoryEnabled) return;

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({
                    xRatio: xRatio,
                    yRatio: yRatio
                }));
            } catch (e) {
                console.warn('Failed to save button position to localStorage:', e);
            }
        }

        initDrag() {
            this.button.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                this.isDragging = true;
                const rect = this.button.getBoundingClientRect();
                this.offsetX = e.clientX - rect.left;
                this.offsetY = e.clientY - rect.top;
                e.preventDefault();
            });

            const throttledMove = throttle((e) => {
                if (!this.isDragging) return;
                const x = Math.max(0, Math.min(e.clientX - this.offsetX, window.innerWidth - this.button.offsetWidth));
                const y = Math.max(0, Math.min(e.clientY - this.offsetY, window.innerHeight - this.button.offsetHeight));
                this.updatePosition(x, y);
            }, 16);

            window.addEventListener('mousemove', throttledMove);
            window.addEventListener('mouseup', () => {
                if (this.isDragging) {
                    this.isDragging = false;
                    const rect = this.button.getBoundingClientRect();
                    this.dragEndXRatio = rect.left / window.innerWidth;
                    this.dragEndYRatio = rect.top / window.innerHeight;
                    this.savePositionToStorage(this.dragEndXRatio, this.dragEndYRatio);
                }
            });
        }

        initResize() {
            const throttledResize = throttle(() => {
                if (this.dragEndXRatio === null || this.dragEndYRatio === null) {
                    this.resetToDefaultPosition();
                    return;
                }

                const newLeft = this.dragEndXRatio * window.innerWidth;
                const newTop = this.dragEndYRatio * window.innerHeight;
                const maxWidth = window.innerWidth - this.button.offsetWidth;
                const maxHeight = window.innerHeight - this.button.offsetHeight;

                const clampedLeft = Math.max(0, Math.min(newLeft, maxWidth));
                const clampedTop = Math.max(0, Math.min(newTop, maxHeight));

                this.updatePosition(clampedLeft, clampedTop);
            }, 100);

            window.addEventListener('resize', throttledResize);
        }

        initContextMenu() {
            this.button.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showContextMenu(e.clientX, e.clientY);
            });

            document.addEventListener('click', () => {
                if (this.contextMenu) {
                    this.contextMenu.remove();
                    this.contextMenu = null;
                }
            });
        }

        showContextMenu(x, y) {
            if (this.contextMenu) {
                this.contextMenu.remove();
            }

            const menu = document.createElement('div');
            menu.className = 'fullscreen-context-menu';
            menu.style.cssText = `
                position: fixed;
                top: ${y}px;
                left: ${x}px;
                background: rgba(255, 255, 255, 0.8);
                backdrop-filter: blur(20px);
                -webkit-backdrop-filter: blur(20px);
                border: 1px solid rgba(255, 255, 255, 0.3);
                border-radius: 12px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.1), 0 4px 12px rgba(0,0,0,0.05);
                z-index: 10000;
                padding: 8px 0;
                min-width: 160px;
                font-size: 14px;
                overflow: hidden;
            `;

            // 记忆位置选项
            const memoryItem = document.createElement('div');
            memoryItem.style.cssText = `
                padding: 10px 16px;
                cursor: pointer;
                user-select: none;
                display: flex;
                align-items: center;
                transition: all 0.2s ease;
            `;

            const memoryCheckMark = document.createElement('div');
            memoryCheckMark.style.cssText = `
                width: 18px;
                height: 18px;
                border: 2px solid #d1d1d6;
                border-radius: 4px;
                margin-right: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.2s ease;
            `;

            if (this.memoryEnabled) {
                memoryCheckMark.style.backgroundColor = '#0a84ff';
                memoryCheckMark.style.borderColor = '#0a84ff';
                memoryCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
            }

            const memoryTextSpan = document.createElement('span');
            memoryTextSpan.textContent = '记忆位置';

            memoryItem.appendChild(memoryCheckMark);
            memoryItem.appendChild(memoryTextSpan);

            memoryItem.addEventListener('mouseenter', () => {
                memoryItem.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
            });
            memoryItem.addEventListener('mouseleave', () => {
                memoryItem.style.backgroundColor = 'transparent';
            });
            memoryItem.addEventListener('click', (e) => {
                e.stopPropagation();
                this.memoryEnabled = !this.memoryEnabled;
                this.saveMemoryEnabledToStorage(this.memoryEnabled);

                if (this.memoryEnabled) {
                    const rect = this.button.getBoundingClientRect();
                    this.dragEndXRatio = rect.left / window.innerWidth;
                    this.dragEndYRatio = rect.top / window.innerHeight;
                    this.savePositionToStorage(this.dragEndXRatio, this.dragEndYRatio);
                    this.toastManager.showToast('已启用记忆位置');
                } else {
                    this.resetToDefaultPosition();
                    this.toastManager.showToast('已禁用记忆位置');
                }

                if (this.memoryEnabled) {
                    memoryCheckMark.style.backgroundColor = '#0a84ff';
                    memoryCheckMark.style.borderColor = '#0a84ff';
                    memoryCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
                } else {
                    memoryCheckMark.style.backgroundColor = 'transparent';
                    memoryCheckMark.style.borderColor = '#d1d1d6';
                    memoryCheckMark.innerHTML = '';
                }

                menu.remove();
                this.contextMenu = null;
            });

            // 日志输出选项
            const logItem = document.createElement('div');
            logItem.style.cssText = `
                padding: 10px 16px;
                cursor: pointer;
                user-select: none;
                display: flex;
                align-items: center;
                transition: all 0.2s ease;
                border-top: 1px solid rgba(0, 0, 0, 0.05);
            `;

            const logCheckMark = document.createElement('div');
            logCheckMark.style.cssText = `
                width: 18px;
                height: 18px;
                border: 2px solid #d1d1d6;
                border-radius: 4px;
                margin-right: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.2s ease;
            `;

            if (isZsxqLogEnabled) {
                logCheckMark.style.backgroundColor = '#0a84ff';
                logCheckMark.style.borderColor = '#0a84ff';
                logCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
            }

            const logTextSpan = document.createElement('span');
            logTextSpan.textContent = '日志输出';

            logItem.appendChild(logCheckMark);
            logItem.appendChild(logTextSpan);

            logItem.addEventListener('mouseenter', () => {
                logItem.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
            });
            logItem.addEventListener('mouseleave', () => {
                logItem.style.backgroundColor = 'transparent';
            });
            logItem.addEventListener('click', (e) => {
                e.stopPropagation();
                const newLogState = !isZsxqLogEnabled;
                toggleZsxqLog(newLogState);

                if (newLogState) {
                    this.toastManager.showToast('已启用日志输出');
                } else {
                    this.toastManager.showToast('已禁用日志输出');
                }

                if (newLogState) {
                    logCheckMark.style.backgroundColor = '#0a84ff';
                    logCheckMark.style.borderColor = '#0a84ff';
                    logCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
                } else {
                    logCheckMark.style.backgroundColor = 'transparent';
                    logCheckMark.style.borderColor = '#d1d1d6';
                    logCheckMark.innerHTML = '';
                }

                menu.remove();
                this.contextMenu = null;
            });

            // 视频进度记忆选项
            const videoProgressItem = document.createElement('div');
            videoProgressItem.style.cssText = `
                padding: 10px 16px;
                cursor: pointer;
                user-select: none;
                display: flex;
                align-items: center;
                transition: all 0.2s ease;
                border-top: 1px solid rgba(0, 0, 0, 0.05);
            `;

            const videoProgressCheckMark = document.createElement('div');
            videoProgressCheckMark.style.cssText = `
                width: 18px;
                height: 18px;
                border: 2px solid #d1d1d6;
                border-radius: 4px;
                margin-right: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.2s ease;
            `;

            if (this.videoProgressMemoryEnabled) {
                videoProgressCheckMark.style.backgroundColor = '#0a84ff';
                videoProgressCheckMark.style.borderColor = '#0a84ff';
                videoProgressCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
            }

            const videoProgressTextSpan = document.createElement('span');
            videoProgressTextSpan.textContent = '记忆视频进度';

            videoProgressItem.appendChild(videoProgressCheckMark);
            videoProgressItem.appendChild(videoProgressTextSpan);

            videoProgressItem.addEventListener('mouseenter', () => {
                videoProgressItem.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
            });
            videoProgressItem.addEventListener('mouseleave', () => {
                videoProgressItem.style.backgroundColor = 'transparent';
            });
            videoProgressItem.addEventListener('click', (e) => {
                e.stopPropagation();
                this.videoProgressMemoryEnabled = !this.videoProgressMemoryEnabled;
                this.saveVideoProgressMemoryEnabledToStorage(this.videoProgressMemoryEnabled);

                if (this.videoProgressMemoryEnabled) {
                    this.toastManager.showToast('已启用记忆视频进度');
                } else {
                    this.toastManager.showToast('已禁用记忆视频进度');
                }

                if (this.videoProgressMemoryEnabled) {
                    videoProgressCheckMark.style.backgroundColor = '#0a84ff';
                    videoProgressCheckMark.style.borderColor = '#0a84ff';
                    videoProgressCheckMark.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="white"><path d="M4.5 8.5L2 6l1-1 1.5 1.5L8 3l1 1-4.5 4.5z"/></svg>';
                } else {
                    videoProgressCheckMark.style.backgroundColor = 'transparent';
                    videoProgressCheckMark.style.borderColor = '#d1d1d6';
                    videoProgressCheckMark.innerHTML = '';
                }

                menu.remove();
                this.contextMenu = null;
            });

            menu.appendChild(memoryItem);
            menu.appendChild(logItem);
            menu.appendChild(videoProgressItem);
            document.body.appendChild(menu);
            this.contextMenu = menu;

            const rect = menu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                menu.style.left = (window.innerWidth - rect.width - 5) + 'px';
            }
            if (rect.bottom > window.innerHeight) {
                menu.style.top = (window.innerHeight - rect.height - 5) + 'px';
            }
        }

        updatePosition(x, y) {
            this.button.style.left = x + 'px';
            this.button.style.top = y + 'px';
            this.button.style.right = 'auto';
            this.button.style.bottom = 'auto';
        }

        resetToDefaultPosition() {
            this.button.style.left = 'auto';
            this.button.style.top = '10px';
            this.button.style.right = '10px';
            this.button.style.bottom = 'auto';
            this.dragEndXRatio = null;
            this.dragEndYRatio = null;
        }

        wasJustDragged() {
            return this.isDragging;
        }
    }

    // ================== 键盘控制模块 ==================
    class KeyboardController {
        constructor(toastManager) {
            this.toastManager = toastManager;
            this.LONG_PRESS_THRESHOLD = 300;
            this.isSetup = false;
            this.keyTimers = new Map();
            this.activeSpeedKeys = new Set();
        }

        setup(fullScreenController, fullScreenButton) {
            if (this.isSetup) return;
            this.isSetup = true;

            const handleKeyDown = (event) => {
                const videoContainer = document.querySelector('.video-container');
                const videoElement = videoContainer?.querySelector('video');
                if (!videoElement) return;

                zsxqLog(`[zsxq] 按键按下: ${event.key}`);

                if (event.key === 'Escape') {
                    if (videoContainer._isPseudoFullScreen) {
                        fullScreenController.exitPseudoFullScreen(videoContainer);
                        this.toastManager.showToast('退出全屏');
                        fullScreenButton.innerText = '全屏';
                        zsxqLog('[zsxq] ESC键触发 - 退出全屏');
                    }
                } else if (event.key === ' ') {
                    event.preventDefault();
                    if (videoElement.paused) {
                        videoElement.play();
                        this.toastManager.showToast('播放');
                        zsxqLog('[zsxq] 空格键触发 - 播放视频');
                    } else {
                        videoElement.pause();
                        this.toastManager.showToast('暂停');
                        zsxqLog('[zsxq] 空格键触发 - 暂停视频');
                    }
                } else if (['ArrowRight', 'ArrowLeft'].includes(event.key)) {
                    event.preventDefault();

                    if (this.keyTimers.has(event.key)) {
                        clearTimeout(this.keyTimers.get(event.key));
                    }

                    const timer = setTimeout(() => {
                        if (!this.activeSpeedKeys.has(event.key)) {
                            videoElement._originalPlaybackRate = videoElement.playbackRate;
                            videoElement.playbackRate = 3.0;
                            this.activeSpeedKeys.add(event.key);
                            this.toastManager.showToast('3倍速播放中');
                            zsxqLog(`[zsxq] ${event.key} 长按触发 - 3倍速播放`);
                        }
                    }, this.LONG_PRESS_THRESHOLD);

                    this.keyTimers.set(event.key, timer);
                } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
                    event.preventDefault();

                    const currentVolume = videoElement.volume;
                    const volumeStep = 0.1;
                    let newVolume;

                    if (event.key === 'ArrowUp') {
                        newVolume = Math.min(1.0, currentVolume + volumeStep);
                        videoElement.volume = newVolume;
                        this.toastManager.showToast(`音量: ${(newVolume * 100).toFixed(0)}%`);
                        zsxqLog(`[zsxq] ArrowUp 触发 - 音量增加到 ${(newVolume * 100).toFixed(0)}%`);
                    } else {
                        newVolume = Math.max(0.0, currentVolume - volumeStep);
                        videoElement.volume = newVolume;
                        this.toastManager.showToast(`音量: ${(newVolume * 100).toFixed(0)}%`);
                        zsxqLog(`[zsxq] ArrowDown 触发 - 音量减少到 ${(newVolume * 100).toFixed(0)}%`);
                    }
                } else {
                    zsxqLog(`[zsxq] 未处理的按键: ${event.key}`);
                }
            };

            const handleKeyUp = (event) => {
                if (['ArrowRight', 'ArrowLeft'].includes(event.key)) {
                    const videoContainer = document.querySelector('.video-container');
                    const videoElement = videoContainer?.querySelector('video');
                    if (!videoElement) return;

                    if (this.keyTimers.has(event.key)) {
                        clearTimeout(this.keyTimers.get(event.key));
                        this.keyTimers.delete(event.key);
                    }

                    if (this.activeSpeedKeys.has(event.key)) {
                        videoElement.playbackRate = videoElement._originalPlaybackRate || 1.0;
                        delete videoElement._originalPlaybackRate;
                        this.activeSpeedKeys.delete(event.key);
                        this.toastManager.showToast('恢复正常速度');
                        zsxqLog(`[zsxq] ${event.key} 松开 - 恢复正常速度`);
                    } else {
                        const direction = event.key === 'ArrowRight' ? 1 : -1;
                        videoElement.currentTime += direction * 5;
                        this.toastManager.showToast(direction > 0 ? '快进 5 秒' : '快退 5 秒');
                        zsxqLog(`[zsxq] ${event.key} 短按触发 - ${direction > 0 ? '快进' : '快退'} 5秒`);
                    }
                }
            };

            window.addEventListener('keydown', handleKeyDown);
            window.addEventListener('keyup', handleKeyUp);

            window.addEventListener('blur', () => {
                for (const [key, timer] of this.keyTimers) {
                    clearTimeout(timer);
                }
                this.keyTimers.clear();

                const videoContainer = document.querySelector('.video-container');
                const videoElement = videoContainer?.querySelector('video');
                if (videoElement && this.activeSpeedKeys.size > 0) {
                    videoElement.playbackRate = videoElement._originalPlaybackRate || 1.0;
                    delete videoElement._originalPlaybackRate;
                    this.activeSpeedKeys.clear();
                }
            });
        }
    }

    // ================== 主逻辑 ==================
    // 注入样式
    const style = document.createElement('style');
    style.textContent = `
        .video-toast {
            position: fixed;
            top: 10%;
            left: 50%;
            transform: translate(-50%, 0);
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            color: white;
            padding: 10px 20px;
            border-radius: 12px;
            z-index: 10000;
            pointer-events: none;
            transition: opacity 0.3s;
            opacity: 0;
            font-size: 14px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .video-toast.show {
            opacity: 1;
        }
        .fullscreen-btn {
            position: fixed;
            top: 10px;
            right: 10px;
            z-index: 9999;
            background: rgba(255, 255, 255, 0.2);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            color: #6495ed;
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 8px 16px;
            cursor: move;
            border-radius: 20px;
            font-size: 14px;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 5px;
            user-select: none;
            white-space: nowrap;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            font-weight: 500;
        }
        .fullscreen-btn:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: translateY(-2px);
            box-shadow: 0 6px 24px rgba(0,0,0,0.15);
        }
        .fullscreen-btn:active {
            transform: translateY(0);
            box-shadow: 0 2px 12px rgba(0,0,0,0.1);
        }
        .fullscreen-btn::before {
            content: '⤢';
            font-size: 16px;
        }
        .fullscreen-context-menu {
            position: fixed;
            background: rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.3);
            border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.1), 0 4px 12px rgba(0,0,0,0.05);
            z-index: 10000;
            padding: 8px 0;
            min-width: 160px;
            font-size: 14px;
            animation: fadeIn 0.2s ease;
            overflow: hidden;
        }
        .context-menu-item {
            padding: 10px 16px;
            cursor: pointer;
            user-select: none;
            transition: background 0.2s;
        }
        .context-menu-item:hover {
            background: rgba(0, 0, 0, 0.05);
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-5px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);

    // 全局变量存储引用，便于调试和清理
    let globalVisibilityFix = null;

    function initWhenVideoContainerExists() {
        const videoContainer = document.querySelector('.video-container');
        if (videoContainer) {
            zsxqLog('[zsxq] 找到视频容器，开始初始化');

            const toastManager = new ToastManager();
            const fullScreenController = new FullScreenController(toastManager);

            const fullScreenButton = document.createElement('button');
            fullScreenButton.className = 'fullscreen-btn';
            fullScreenButton.innerText = '全屏';
            document.body.appendChild(fullScreenButton);

            const buttonManager = new ButtonManager(fullScreenButton, toastManager);

            // 全屏点击逻辑
            fullScreenButton.addEventListener('click', (e) => {
                if (buttonManager.wasJustDragged()) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }

                const videoContainer = document.querySelector('.video-container');
                if (!videoContainer) {
                    toastManager.showToast('错误：未找到视频');
                    return;
                }

                if (videoContainer._isPseudoFullScreen) {
                    fullScreenController.exitPseudoFullScreen(videoContainer);
                    toastManager.showToast('退出全屏');
                    fullScreenButton.innerText = '全屏';
                } else {
                    fullScreenController.enterPseudoFullScreen(videoContainer);
                    toastManager.showToast('进入全屏 (按ESC退出)');
                    fullScreenButton.innerText = '退出全屏';
                }
            });

            showFirstTimeNotice();

            // 键盘控制
            const keyboardController = new KeyboardController(toastManager);
            keyboardController.setup(fullScreenController, fullScreenButton);

            // 视频进度记忆功能
            const videoElement = videoContainer.querySelector('video');
            if (videoElement) {
                videoElement.addEventListener('loadedmetadata', () => {
                    if (buttonManager.videoProgressMemoryEnabled && fullScreenController.restoreVideoProgress(videoElement)) {
                        toastManager.showToast('已恢复播放进度');
                    }
                });

                let lastSavedTime = 0;
                videoElement.addEventListener('timeupdate', () => {
                    if (buttonManager.videoProgressMemoryEnabled) {
                        const currentTime = videoElement.currentTime;
                        const duration = videoElement.duration;

                        if (currentTime > 0 &&
                            duration > 0 &&
                            (currentTime - lastSavedTime) >= 5) {
                            fullScreenController.saveVideoProgress(currentTime, duration);
                            lastSavedTime = currentTime;
                        }
                    }
                });

                window.addEventListener('beforeunload', () => {
                    if (buttonManager.videoProgressMemoryEnabled &&
                        videoElement.currentTime > 0 &&
                        videoElement.duration > 0) {
                        fullScreenController.saveVideoProgress(videoElement.currentTime, videoElement.duration);
                    }
                });
            }

            // 页面可见性修复 - 修复切换tab后控制条消失的问题
            globalVisibilityFix = new VisibilityFixController(toastManager);
            globalVisibilityFix.setup();

            // 页面卸载时清理
            window.addEventListener('beforeunload', () => {
                if (globalVisibilityFix) {
                    globalVisibilityFix.destroy();
                }
            });

            zsxqLog('[zsxq] 初始化完成');
            return true;
        }
        return false;
    }

    // 立即尝试初始化
    if (!initWhenVideoContainerExists()) {
        zsxqLog('[zsxq] 未找到视频容器，启动MutationObserver监听');

        // 使用 MutationObserver 监听 DOM 变化
        const observer = new MutationObserver(() => {
            if (initWhenVideoContainerExists()) {
                observer.disconnect();
                zsxqLog('[zsxq] MutationObserver已停止');
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // 超时后如果还没找到，重新检查一次
        setTimeout(() => {
            if (!document.querySelector('.video-container')) {
                zsxqLog('[zsxq] 超时未找到视频容器，尝试再次检查');
                initWhenVideoContainerExists();
            }
        }, 10000);
    }
})();