import { LitElement, html, css, svg } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { Task } from '@lit/task';

import type { ChatItem } from './chatStore';
import { fetchMessages, fetchWithAuth } from './chatStore';

const API_BASE_URL = ((import.meta as any).env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

const sparkle = svg`
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
        <defs>
            <linearGradient id="spark-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#4285f4" />
                <stop offset="50%" stop-color="#9b72cb" />
                <stop offset="100%" stop-color="#d96570" />
            </linearGradient>
        </defs>
        <path fill="url(#spark-grad)" d="M12 2c.6 5.6 4.4 9.4 10 10-5.6.6-9.4 4.4-10 10-.6-5.6-4.4-9.4-10-10 5.6-.6 9.4-4.4 10-10z" />
    </svg>`;

const sendIcon = svg`
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path fill="currentColor" d="M3.4 20.4 22 12 3.4 3.6 3.4 10l13.2 2-13.2 2z" />
    </svg>`;

const micIcon = svg`
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z" />
    </svg>`;

@customElement("chat-frame")
export class chatFrame extends LitElement {
    @property({ type: String }) text = "";
    @state() private history: ChatItem[] = [];
    @state() private currentQuestion: string = "";
    @state() private currentAnswer: string = "";
    @state() private isGenerating: boolean = false;
    @property({ type: Number }) private dateData = 0;
    @state() private conversationId: string | null = null;
    @state() sources = ""
    static styles = css`
        :host {
            --bg: #ffffff;
            --surface: #f0f4f9;
            --surface-hover: #e3e8ef;
            --text: #1f1f1f;
            --text-secondary: #5f6368;
            --accent: #0b57d0;
            display: flex;
            flex-direction: column;
            flex: 1;
            min-width: 0;
            height: 100vh;
            background: var(--bg);
            color: var(--text);
            font-family: "Google Sans", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }

        .topbar {
            padding: 16px 24px;
            font-size: 20px;
            color: var(--text-secondary);
            flex-shrink: 0;
        }

        .scroll-area {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
        }

        .conversation {
            width: min(820px, 100%);
            margin: 0 auto;
            padding: 8px 24px 24px;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            gap: 28px;
        }

        .welcome {
            width: min(820px, 100%);
            margin: auto;
            padding: 24px;
            box-sizing: border-box;
        }
        .greeting {
            font-size: clamp(32px, 5vw, 52px);
            font-weight: 500;
            line-height: 1.2;
            margin: 0 0 8px;
            background: linear-gradient(74deg, #4285f4 0%, #9b72cb 40%, #d96570 100%);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            width: fit-content;
        }
        .greeting-sub {
            font-size: clamp(26px, 4vw, 44px);
            font-weight: 500;
            color: #c4c7c5;
            margin: 0 0 40px;
        }

        .message-pair { display: flex; flex-direction: column; gap: 24px; }

        .user-row { display: flex; justify-content: flex-end; }
        .user-bubble {
            background: var(--surface);
            padding: 12px 20px;
            border-radius: 22px;
            max-width: 75%;
            font-size: 16px;
            line-height: 1.6;
            white-space: pre-wrap;
            word-break: break-word;
        }

        .bot-row { display: flex; gap: 16px; align-items: flex-start; }
        .bot-avatar {
            width: 32px;
            height: 32px;
            flex-shrink: 0;
            margin-top: 2px;
        }
        .bot-avatar.thinking { animation: pulse 1.2s ease-in-out infinite; }
        @keyframes pulse {
            0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; }
            50% { transform: scale(0.8) rotate(90deg); opacity: 0.6; }
        }
        .bot-content {
            flex: 1;
            min-width: 0;
            font-size: 16px;
            line-height: 1.75;
            white-space: pre-wrap;
            word-break: break-word;
        }
        .bot-content a {
            color: var(--accent);
            text-decoration: underline;
            overflow-wrap: anywhere;
        }
        .thinking-text { color: var(--text-secondary); }

        .composer-wrap {
            flex-shrink: 0;
            width: min(820px, 100%);
            margin: 0 auto;
            padding: 8px 24px 12px;
            box-sizing: border-box;
        }
        .composer {
            display: flex;
            align-items: center;
            gap: 8px;
            background: var(--surface);
            border-radius: 32px;
            padding: 8px 12px 8px 24px;
        }
        .composer:focus-within { box-shadow: 0 1px 6px rgba(32, 33, 36, 0.28); background: #fff; }
        .composer input {
            flex: 1;
            border: none;
            outline: none;
            background: transparent;
            font: inherit;
            font-size: 16px;
            color: var(--text);
            padding: 10px 0;
            min-width: 0;
        }
        .icon-button {
            width: 44px;
            height: 44px;
            border: none;
            border-radius: 50%;
            background: transparent;
            color: var(--text-secondary);
            cursor: pointer;
            display: grid;
            place-items: center;
            transition: background 0.15s;
        }
        .icon-button:hover:not(:disabled) { background: var(--surface-hover); }
        .icon-button.send { color: var(--accent); }
        .icon-button:disabled { opacity: 0.4; cursor: default; }
        .disclaimer {
            text-align: center;
            font-size: 12px;
            color: var(--text-secondary);
            margin: 10px 0 0;
        }

        @media (max-width: 600px) {
            .conversation, .composer-wrap { padding-left: 12px; padding-right: 12px; }
            .user-bubble { max-width: 90%; }
        }
    `;

    connectedCallback() {
        super.connectedCallback();
        window.addEventListener('new-chat', this.resetChat);
        window.addEventListener('open-chat', this.openChat);
        window.addEventListener('auth-changed', this.handleAuthChanged);
    }

    disconnectedCallback() {
        window.removeEventListener('new-chat', this.resetChat);
        window.removeEventListener('open-chat', this.openChat);
        window.removeEventListener('auth-changed', this.handleAuthChanged);
        super.disconnectedCallback();
    }

    private handleAuthChanged = () => {
        if (!localStorage.getItem('access_token')) {
            this.resetChat();
        }
    };

    private resetChat = () => {
        this.conversationId = null;
        this.history = [];
        this.currentQuestion = "";
        this.currentAnswer = "";
        this.isGenerating = false;
        this.text = "";
        this.dateData = 0;
    };

    private openChat = async (event: Event) => {
        const id = (event as CustomEvent<{ id: string }>).detail?.id;
        if (!id) return;
        this.conversationId = id;
        this.currentQuestion = "";
        this.currentAnswer = "";
        this.isGenerating = false;
        this.text = "";
        this.dateData = 0;

        const result = await fetchMessages(id);
        if (result && Array.isArray(result.items)) {
            this.history = result.items;
        } else {
            this.history = [];
        }
    };

    updated(changed: Map<string, unknown>) {
        if (changed.has('currentAnswer') || changed.has('currentQuestion') || changed.has('history')) {
            const area = this.renderRoot.querySelector('.scroll-area');
            if (area) area.scrollTop = area.scrollHeight;
        }
    }

    private handleInputChange(event: Event) {
        this.text = (event.target as HTMLInputElement).value;
    }

    private handleKeyDown(event: KeyboardEvent) {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            this.handleButtonSubmit();
        }
    }

    private recordSetting() {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.error("Speech recognition is not supported in this browser.");
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = 'vi-VN';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.onresult = (event: any) => {
            this.text = Array.from(event.results)
                .map((result: any) => result[0])
                .map((result: any) => result.transcript)
                .join('');
        };
        recognition.start();
    }

    private handleButtonSubmit() {
        if (this.isGenerating) return;
        const queryText = this.text.trim();
        if (queryText.length === 0) {
            this.recordSetting();
            return;
        }

        this.currentQuestion = queryText;
        this.currentAnswer = "";
        this.isGenerating = true;
        this.text = "";
        this.dateData = Date.now();
    }

    private _logtask = new Task(this, {
        task: async ([queryText, dateData], { signal }) => {
            if (!queryText || !dateData) return;

            const streamUrl = `${API_BASE_URL}/api/event-stream?${dateData}`;
            const askUrl = `${API_BASE_URL}/api/ask`;

            const eventSource = new EventSource(streamUrl);
            const queue: string[] = [];
            let resolveNext: (() => void) | null = null;
            let streamEnded = false;
            let askSent = false;

            const notifyQueue = () => {
                if (resolveNext) {
                    resolveNext();
                    resolveNext = null;
                }
            };

            const handleMessage = (e: MessageEvent) => {
                if (e.data === '[DONE]' || e.data.trim() === '[DONE]') {
                    eventSource.close();
                    streamEnded = true;
                    this.isGenerating = false;
                    notifyQueue();
                    return;
                }
                let chunk: any;
                try {
                    chunk = JSON.parse(e.data);
                    console.log("Received chunk:", chunk);
                } catch (error) {
                    console.error("Invalid answer chunk from server.", error);
                    return;
                }
                
                queue.push(chunk);
                notifyQueue();
            };

            const handleError = () => {
                eventSource.close();
                streamEnded = true;
                this.isGenerating = false;
                notifyQueue();
            };

            const handleOpen = async () => {
                this.sources = ""
                if (askSent) return;
                askSent = true;
                try {
                    const request = await fetchWithAuth(askUrl, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            text_origin: queryText,
                            conversation_id: this.conversationId || undefined,
                        }),
                        signal,
                    });

                    if (!request.ok) {
                        handleError();
                    } else {
                        const resData = await request.json().catch(() => ({}));
                        if (resData.conversation_id) {
                            this.conversationId = resData.conversation_id;
                        }
                        this.sources = resData["sources"]
                    }
                    
                } catch (error) {
                    console.error("Error calling /api/ask:", error);
                    handleError();
                }
            };

            eventSource.addEventListener("open", handleOpen);
            eventSource.addEventListener("message", handleMessage);
            eventSource.addEventListener("error", handleError);

            signal.addEventListener("abort", () => {
                eventSource.close();
                notifyQueue();
            });

            try {

                while (!signal.aborted && !streamEnded) {
                    if (queue.length === 0) {
                        await new Promise<void>((resolve) => {
                            resolveNext = resolve;
                        });
                    }
                    while (queue.length > 0 && !signal.aborted) {
                        this.currentAnswer += queue.shift() || "";
                    }
                }
            } catch (error) {
                console.error("error: " + error);
            } finally {
                eventSource.removeEventListener("open", handleOpen);
                eventSource.removeEventListener("message", handleMessage);
                eventSource.removeEventListener("error", handleError);
                eventSource.close();

                if (!signal.aborted && (this.currentQuestion || this.currentAnswer)) {
                    this.history = [
                        ...this.history,
                        {
                            question: this.currentQuestion,
                            answer: this.currentAnswer || "Không có phản hồi từ máy chủ.",
                        },
                    ];
                    this.currentQuestion = "";
                    this.currentAnswer = "";

                    if (this.conversationId) {
                        window.dispatchEvent(
                            new CustomEvent('history-changed', {
                                detail: { activeId: this.conversationId },
                            })
                        );
                    }
                }
            }
        },
        args: () => [this.currentQuestion, this.dateData] as const,
    });

    private renderAnswerLinks(answer: string) {
        const urlPattern = /(?:https?:\/\/|www\.)[^\s<]+/gi;
        const parts: unknown[] = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = urlPattern.exec(answer)) !== null) {
            if (match.index > lastIndex) {
                parts.push(answer.slice(lastIndex, match.index));
            }

            const matchedText = match[0];
            const trailingPunctuation = matchedText.match(/[),.!;:?]+$/)?.[0] ?? "";
            const url = trailingPunctuation
                ? matchedText.slice(0, -trailingPunctuation.length)
                : matchedText;

            if (url) {
                const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                parts.push(html`<a href=${href} target="_blank" rel="noopener noreferrer">${"\n"+url}</a>`);
                if (trailingPunctuation) {
                    parts.push(trailingPunctuation);
                }
            } else {
                parts.push(matchedText);
            }

            lastIndex = match.index + matchedText.length;
        }

        if (lastIndex < answer.length) {
            parts.push(answer.slice(lastIndex));
        }

        return parts.length > 0 ? parts : answer;
    }

    private renderBotMessage(answer: string, sources: string = "", thinking = false) {
        return html`
            <div class="bot-row">
                <div class="bot-avatar ${thinking ? 'thinking' : ''}">${sparkle}</div>
                <div class="bot-content">${answer ? this.renderAnswerLinks(answer) : html`<span class="thinking-text">Đang suy nghĩ…</span>`}</div>
            </div>
        `;
    }

    private renderWelcome() {
        return html`
            <div class="welcome">
                <h1 class="greeting">Xin chào!</h1>
                <p class="greeting-sub">Bạn cần tư vấn linh kiện gì hôm nay?</p>
            </div>
        `;
    }

    render() {
        const hasChat = this.history.length > 0 || this.currentQuestion !== "";
        const empty = this.text.trim().length === 0;
        return html`
            <div class="topbar">Chatbot tư vấn linh kiện</div>

            <div class="scroll-area">
                ${hasChat ? html`
                    <div class="conversation">
                        ${this.history.map(item => html`
                            <div class="message-pair">
                                <div class="user-row"><div class="user-bubble">${item.question}</div></div>
                                ${this.renderBotMessage(item.answer)}
                            </div>
                        `)}
                        ${this.currentQuestion ? html`
                            <div class="message-pair">
                                <div class="user-row"><div class="user-bubble">${this.currentQuestion}</div></div>
                                ${this.renderBotMessage(this.currentAnswer.replace(",", ""),this.sources, this.isGenerating)}
                                
                            </div>
                        ` : null}
                    </div>
                ` : this.renderWelcome()}
            </div>

            <div class="composer-wrap">
                <div class="composer">
                    <input
                        .value=${this.text}
                        @input=${this.handleInputChange}
                        @keydown=${this.handleKeyDown}
                        type="text"
                        placeholder="Nhập câu hỏi cho chatbot"
                        aria-label="Nhập câu hỏi"
                    />
                    <button
                        class="icon-button ${empty ? '' : 'send'}"
                        @click=${this.handleButtonSubmit}
                        ?disabled=${this.isGenerating}
                        aria-label=${empty ? 'Nói để nhập' : 'Gửi'}
                    >${empty ? micIcon : sendIcon}</button>
                </div>
                <p class="disclaimer">Chatbot chỉ trả lời dựa trên dữ liệu có sẵn; hãy kiểm chứng thông tin giá và thông số trước khi mua.</p>
            </div>
        `;
    }
}
