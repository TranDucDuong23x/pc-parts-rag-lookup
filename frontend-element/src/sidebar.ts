import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { Router } from '@lit-labs/router';
import './signin';
import './signup';
import './chatFrame';
import { routes } from './routers/route';
import {
    type ConversationSummary,
    deleteConversation,
    fetchConversations,
    logout,
    restoreSession,
} from './chatStore';

@customElement('app-sidebar')
export class AppSidebar extends LitElement {
    private _router = new Router(this, routes);
    @property({ type: Boolean }) collapsed = false;
    @state() private isAuthenticated = Boolean(localStorage.getItem('access_token'));
    @state() private userEmail = localStorage.getItem('user_email') || '';
    @state() private conversations: ConversationSummary[] = [];
    @state() private activeChatId: string | null = null;
    @state() private searchQuery: string = '';
    @state() private isLoading: boolean = false;
    @state() private historyError: string = '';
    @state() private signOutError: string = '';
    @state() private isSigningOut: boolean = false;

    static styles = css`
        :host {
            display: flex;
            width: 100%;
            height: 100vh;
            font-family: "Google Sans", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background: #ffffff;
        }
        * { box-sizing: border-box; }

        main {
            flex: 1;
            min-width: 0;
            height: 100vh;
            overflow: hidden;
            display: flex;
        }

        .sidebar {
            display: flex;
            flex-direction: column;
            width: 280px;
            height: 100vh;
            padding: 12px;
            background: #f0f4f9;
            transition: width 0.2s ease;
            overflow: hidden;
            flex-shrink: 0;
        }
        .sidebar.collapsed { width: 68px; }

        .icon-button {
            width: 44px;
            height: 44px;
            border: none;
            border-radius: 50%;
            background: transparent;
            color: #444746;
            cursor: pointer;
            display: grid;
            place-items: center;
            flex-shrink: 0;
        }
        .icon-button:hover { background: #dde3ea; }

        .new-chat {
            margin: 20px 0 12px;
            height: 44px;
            border: none;
            border-radius: 22px;
            background: #dde3ea;
            color: #444746;
            font: inherit;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 0 16px;
            cursor: pointer;
            white-space: nowrap;
            width: fit-content;
            min-width: 44px;
            transition: background 0.15s;
        }
        .new-chat:hover { background: #d3dae3; }

        .label { white-space: nowrap; }
        .collapsed .label, .collapsed .user-status, .collapsed .history-section { display: none; }
        .collapsed .new-chat { padding: 0; width: 44px; justify-content: center; }

        .history-section {
            flex: 1;
            min-height: 0;
            display: flex;
            flex-direction: column;
            margin-top: 4px;
            overflow: hidden;
        }
        .history-heading {
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            color: #5f6368;
            padding: 4px 12px 6px;
            margin: 0;
        }

        .search-box {
            display: flex;
            align-items: center;
            background: #ffffff;
            border: 1px solid #c4c7c5;
            border-radius: 18px;
            padding: 4px 10px;
            margin: 0 4px 10px;
            gap: 6px;
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        .search-box:focus-within {
            border-color: #0b57d0;
            box-shadow: 0 0 0 1px #0b57d0;
        }
        .search-icon {
            color: #5f6368;
            flex-shrink: 0;
        }
        .search-input {
            border: none;
            outline: none;
            background: transparent;
            font: inherit;
            font-size: 13px;
            width: 100%;
            color: #1f1f1f;
        }
        .clear-search {
            border: none;
            background: transparent;
            color: #5f6368;
            cursor: pointer;
            font-size: 16px;
            line-height: 1;
            padding: 0 2px;
            border-radius: 50%;
        }
        .clear-search:hover { color: #1f1f1f; }

        .history-list {
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding-right: 2px;
        }
        .history-empty {
            font-size: 13px;
            color: #747775;
            padding: 12px;
            text-align: center;
        }

        .history-item {
            display: flex;
            align-items: center;
            gap: 10px;
            height: 38px;
            padding: 0 10px 0 14px;
            border-radius: 9999px;
            color: #1f1f1f;
            font-size: 14px;
            cursor: pointer;
            user-select: none;
            transition: background 0.15s, color 0.15s;
        }
        .history-item:hover { background: #dde3ea; }
        .history-item.active {
            background: #d3e3fd;
            color: #041e49;
            font-weight: 500;
        }
        .history-icon {
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            color: #444746;
        }
        .history-item.active .history-icon { color: #041e49; }
        .history-title {
            flex: 1;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .history-delete {
            width: 26px;
            height: 26px;
            border: none;
            border-radius: 50%;
            background: transparent;
            color: #444746;
            cursor: pointer;
            display: grid;
            place-items: center;
            flex-shrink: 0;
            opacity: 0;
            transition: opacity 0.15s, background 0.15s;
        }
        .history-item:hover .history-delete,
        .history-delete:focus-visible {
            opacity: 1;
        }
        .history-delete:hover { background: rgba(0, 0, 0, 0.08); color: #b3261e; }

        .guest-notice {
            margin: 8px 4px;
            padding: 16px 12px;
            background: #ffffff;
            border: 1px dashed #c4c7c5;
            border-radius: 16px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 8px;
        }
        .guest-notice-icon {
            color: #0b57d0;
        }
        .guest-notice-text {
            font-size: 13px;
            color: #444746;
            line-height: 1.4;
        }
        .guest-login-btn {
            margin-top: 4px;
            padding: 6px 14px;
            background: #0b57d0;
            color: #ffffff;
            border: none;
            border-radius: 16px;
            font: inherit;
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            transition: background 0.15s;
        }
        .guest-login-btn:hover {
            background: #0a4cb8;
        }

        .spacer { flex: 1; }
        .sidebar:not(.collapsed) .spacer { display: none; }

        .account {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding-top: 8px;
            border-top: 1px solid #dde3ea;
        }
        .collapsed .account { display: none; }
        .user-status {
            font-size: 12px;
            color: #444746;
            word-break: break-all;
            padding: 0 4px;
        }
        .auth-error {
            font-size: 12px;
            color: #b3261e;
            margin: 0;
        }
        .sign-button {
            height: 40px;
            border: 1px solid #c4c7c5;
            border-radius: 20px;
            background: transparent;
            color: #0b57d0;
            font: inherit;
            font-size: 14px;
            cursor: pointer;
            transition: background 0.15s;
        }
        .sign-button:hover { background: #e3e8ef; }
        .sign-button.primary { background: #0b57d0; color: #fff; border-color: #0b57d0; }
        .sign-button.primary:hover { background: #0a4cb8; }

        @media (max-width: 700px) {
            .sidebar { width: 68px; }
            .sidebar .label, .sidebar .account, .sidebar .history-section { display: none; }
        }
    `;

    private async loadHistory() {
        if (!this.isAuthenticated) {
            this.conversations = [];
            return;
        }
        this.isLoading = true;
        this.historyError = '';
        try {
            this.conversations = await fetchConversations();
        } catch (error) {
            console.error('Không thể tải lịch sử hội thoại:', error);
            this.historyError = 'Không thể tải lịch sử hội thoại. Vui lòng thử lại.';
        } finally {
            this.isLoading = false;
        }
    }

    private syncAuthState = async () => {
        if (!localStorage.getItem('access_token') && localStorage.getItem('user_email')) {
            try {
                await restoreSession();
            } catch (error) {
                console.error('Không thể khôi phục phiên đăng nhập:', error);
            }
        }
        this.isAuthenticated = Boolean(localStorage.getItem('access_token'));
        this.userEmail = localStorage.getItem('user_email') || '';
        if (this.isAuthenticated) {
            this.loadHistory();
        } else {
            this.conversations = [];
            this.activeChatId = null;
        }
    };

    private handleHistoryChanged = async (event: Event) => {
        if (!this.isAuthenticated) return;
        await this.loadHistory();
        const activeId = (event as CustomEvent<{ activeId?: string }>).detail?.activeId;
        if (activeId) {
            this.activeChatId = activeId;
        }
    };

    private handleRetryHistory = () => {
        void this.loadHistory();
    };

    private handlePopState = () => {
        this.requestUpdate();
    };

    connectedCallback() {
        super.connectedCallback();
        this.syncAuthState();
        window.addEventListener('storage', this.syncAuthState);
        window.addEventListener('auth-changed', this.syncAuthState as EventListener);
        window.addEventListener('history-changed', this.handleHistoryChanged);
        window.addEventListener('popstate', this.handlePopState);
    }

    disconnectedCallback() {
        window.removeEventListener('storage', this.syncAuthState);
        window.removeEventListener('auth-changed', this.syncAuthState as EventListener);
        window.removeEventListener('history-changed', this.handleHistoryChanged);
        window.removeEventListener('popstate', this.handlePopState);
        super.disconnectedCallback();
    }

    private navigateTo(url: string) {
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
        this.requestUpdate();
    }

    private handleSignedUp = () => {
        this.navigateTo("/sign-up");
    };

    private handleSignedIn = () => {
        this.navigateTo("/sign-in");
    };

    private handleSignOut = async () => {
        this.isSigningOut = true;
        this.signOutError = '';
        try {
            await logout();
        } catch (error) {
            console.error('Không thể đăng xuất:', error);
            this.signOutError = 'Không thể đăng xuất. Vui lòng thử lại.';
            this.isSigningOut = false;
            return;
        }

        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user_email');
        localStorage.removeItem('is_authenticated');
        this.activeChatId = null;
        this.isSigningOut = false;
        this.syncAuthState();
        window.dispatchEvent(new CustomEvent('auth-changed'));
        window.dispatchEvent(new CustomEvent('new-chat'));
        this.navigateTo('/');
    };

    private handleCollapse = () => {
        this.collapsed = !this.collapsed;
    };

    private handleNewChat = () => {
        this.activeChatId = null;
        if (window.location.pathname !== '/' && window.location.pathname !== '/app') {
            this.navigateTo('/');
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('new-chat'));
            }, 50);
            return;
        }
        window.dispatchEvent(new CustomEvent('new-chat'));
    };

    private handleOpenConversation(id: string) {
        this.activeChatId = id;
        if (window.location.pathname !== '/' && window.location.pathname !== '/app') {
            this.navigateTo('/');
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('open-chat', { detail: { id } }));
            }, 50);
            return;
        }
        window.dispatchEvent(new CustomEvent('open-chat', { detail: { id } }));
    }

    private async handleDeleteConversation(event: Event, id: string) {
        event.stopPropagation();
        const confirmed = window.confirm("Bạn có chắc muốn xóa cuộc trò chuyện này?");
        if (!confirmed) return;
        const success = await deleteConversation(id);
        if (success) {
            this.conversations = this.conversations.filter(c => c.id !== id);
            if (this.activeChatId === id) {
                this.activeChatId = null;
                window.dispatchEvent(new CustomEvent('new-chat'));
            }
        }
    }

    render() {
        const isAuthPage = ['/sign-in', '/sign-up'].includes(window.location.pathname);
        if (isAuthPage) {
            return html`<main>${this._router.outlet()}</main>`;
        }

        const filteredConversations = this.searchQuery.trim()
            ? this.conversations.filter(c =>
                c.title.toLowerCase().includes(this.searchQuery.toLowerCase().trim())
            )
            : this.conversations;

        return html`
            <div class="sidebar ${this.collapsed ? 'collapsed' : ''}">
                <button class="icon-button" @click=${this.handleCollapse} aria-label="Thu gọn/mở rộng menu">
                    <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>
                </button>

                <button class="new-chat" @click=${this.handleNewChat}>
                    <svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
                    <span class="label">Cuộc trò chuyện mới</span>
                </button>

                <div class="history-section">
                    <p class="history-heading">Gần đây</p>

                    ${!this.isAuthenticated
                        ? html`
                            <div class="guest-notice">
                                <svg class="guest-notice-icon" viewBox="0 0 24 24" width="24" height="24">
                                    <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                                </svg>
                                <span class="guest-notice-text">Đăng nhập để lưu lịch sử trò chuyện</span>
                                <button class="guest-login-btn" @click=${this.handleSignedIn}>Đăng nhập ngay</button>
                            </div>
                        `
                        : html`
                            <div class="search-box">
                                <svg class="search-icon" viewBox="0 0 24 24" width="16" height="16">
                                    <path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                                </svg>
                                <input
                                    type="text"
                                    class="search-input"
                                    placeholder="Tìm kiếm hội thoại..."
                                    .value=${this.searchQuery}
                                    @input=${(e: Event) => this.searchQuery = (e.target as HTMLInputElement).value}
                                />
                                ${this.searchQuery ? html`
                                    <button class="clear-search" @click=${() => this.searchQuery = ''} title="Xóa tìm kiếm">×</button>
                                ` : ''}
                            </div>

                            <div class="history-list">
                                ${this.isLoading && this.conversations.length === 0
                                    ? html`<div class="history-empty">Đang tải lịch sử…</div>`
                                    : this.historyError
                                    ? html`
                                        <div class="history-empty">
                                            ${this.historyError}
                                            <button class="clear-search" @click=${this.handleRetryHistory}>Thử lại</button>
                                        </div>
                                    `
                                    : filteredConversations.length === 0
                                    ? html`<div class="history-empty">${this.searchQuery ? 'Không tìm thấy kết quả' : 'Chưa có cuộc trò chuyện nào'}</div>`
                                    : filteredConversations.map(
                                          (conv) => html`
                                              <div
                                                  class="history-item ${this.activeChatId === conv.id ? 'active' : ''}"
                                                  @click=${() => this.handleOpenConversation(conv.id)}
                                                  title=${conv.title}
                                              >
                                                  <svg class="history-icon" viewBox="0 0 24 24">
                                                      <path
                                                          fill="currentColor"
                                                          d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14H5.17L4 17.17V4h16v12z"
                                                      />
                                                  </svg>
                                                  <span class="history-title">${conv.title}</span>
                                                  <button
                                                      class="history-delete"
                                                      @click=${(e: Event) => this.handleDeleteConversation(e, conv.id)}
                                                      aria-label="Xóa cuộc trò chuyện"
                                                      title="Xóa cuộc trò chuyện"
                                                  >
                                                      <svg viewBox="0 0 24 24" width="16" height="16">
                                                          <path
                                                              fill="currentColor"
                                                              d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                                                          />
                                                      </svg>
                                                  </button>
                                              </div>
                                          `,
                                      )}
                            </div>
                        `}
                </div>

                <div class="spacer"></div>

                <div class="account">
                    ${this.isAuthenticated
                        ? html`
                            <div class="user-status">Đã đăng nhập: ${this.userEmail}</div>
                            ${this.signOutError ? html`<p class="auth-error">${this.signOutError}</p>` : ''}
                            <button class="sign-button" ?disabled=${this.isSigningOut} @click=${this.handleSignOut}>
                                ${this.isSigningOut ? 'Đang đăng xuất…' : 'Đăng xuất'}
                            </button>
                        `
                        : html`
                            <button class="sign-button primary" @click=${this.handleSignedIn}>Đăng nhập</button>
                            <button class="sign-button" @click=${this.handleSignedUp}>Đăng ký</button>
                        `}
                </div>
            </div>

            <main>
                ${this._router.outlet()}
            </main>
        `;
    }
}
