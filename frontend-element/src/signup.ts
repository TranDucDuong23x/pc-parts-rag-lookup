import { LitElement, html, svg } from "lit";
import { customElement, state } from "lit/decorators.js";
import { API_BASE_URL, authStyles, formatAuthError, isValidEmail, passwordRules } from "./authShared";

const logo = svg`
    <svg class="logo" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
            <linearGradient id="auth-grad-up" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#4285f4" />
                <stop offset="50%" stop-color="#9b72cb" />
                <stop offset="100%" stop-color="#d96570" />
            </linearGradient>
        </defs>
        <path fill="url(#auth-grad-up)" d="M12 2c.6 5.6 4.4 9.4 10 10-5.6.6-9.4 4.4-10 10-.6-5.6-4.4-9.4-10-10 5.6-.6 9.4-4.4 10-10z" />
    </svg>`;

const eyeOpen = svg`<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-6.2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"/></svg>`;
const eyeOff = svg`<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M2.8 2.8 1.4 4.2l3 3C2.9 8.4 1.7 10 1 12c1 2.5 5 7 11 7 1.8 0 3.4-.4 4.8-1l3 3 1.4-1.4L2.8 2.8zM12 17a5 5 0 0 1-5-5c0-.6.1-1.2.3-1.7l1.6 1.6A3 3 0 0 0 12 15c.2 0 .4 0 .6-.1l1.6 1.6c-.7.3-1.4.5-2.2.5zm10-5c-.6 1.5-2 3.4-4 4.9l-2.5-2.5c.3-.7.5-1.4.5-2.4a5 5 0 0 0-5-5c-.8 0-1.6.2-2.2.6L7.2 5.3C8.4 5.1 10.1 5 12 5c6 0 10 4.5 10 7z"/></svg>`;

@customElement("sign-up")
export class SignUp extends LitElement {
    @state() private username = "";
    @state() private email = "";
    @state() private password = "";
    @state() private confirmPassword = "";
    @state() private showPassword = false;
    @state() private loading = false;
    @state() private errorMessage = "";
    @state() private successMessage = "";

    static styles = authStyles;

    private validate(): string {
        if (!/^[A-Za-z0-9]{3,128}$/.test(this.username.trim())) {
            return "Tên người dùng chỉ gồm chữ cái và số (không dấu, không khoảng trắng), tối thiểu 3 ký tự.";
        }
        if (!isValidEmail(this.email.trim())) {
            return "Vui lòng nhập email hợp lệ, ví dụ ten@gmail.com.";
        }
        if (!passwordRules.every((rule) => rule.test(this.password))) {
            return "Mật khẩu chưa đáp ứng đủ các yêu cầu bên dưới.";
        }
        if (this.password !== this.confirmPassword) {
            return "Mật khẩu xác nhận không khớp.";
        }
        return "";
    }

    private async handleSubmit(event: SubmitEvent) {
        event.preventDefault();
        if (this.loading) return;

        this.errorMessage = this.validate();
        this.successMessage = "";
        if (this.errorMessage) return;

        this.loading = true;
        try {
            const request = await fetch(`${API_BASE_URL}/api/register?next=/sign-in`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_name: this.username.trim(),
                    email: this.email.trim(),
                    password: this.password,
                    confirm_password: this.confirmPassword,
                }),
            });
            const response = await request.json().catch(() => ({}));

            if (!request.ok) {
                this.errorMessage = formatAuthError(request.status, response.detail);
                return;
            }

            this.successMessage = "Đăng ký thành công! Đang chuyển đến trang đăng nhập…";
            window.setTimeout(() => {
                const target = response["redirect_url"] || "/sign-in";
                window.history.pushState({}, '', target);
                window.dispatchEvent(new PopStateEvent('popstate'));
            }, 1200);
        } catch {
            this.errorMessage = "Không thể kết nối đến máy chủ. Hãy kiểm tra backend đã chạy chưa.";
        } finally {
            this.loading = false;
        }
    }

    render() {
        const confirmTyped = this.confirmPassword.length > 0;
        const matches = this.password === this.confirmPassword;
        return html`
            <div class="card">
                ${logo}
                <h1>Tạo tài khoản</h1>
                <p class="subtitle">để sử dụng Chatbot tư vấn linh kiện</p>

                <form novalidate @submit=${this.handleSubmit}>
                    ${this.errorMessage
                        ? html`<div class="alert error" role="alert">${this.errorMessage}</div>`
                        : ""}
                    ${this.successMessage
                        ? html`<div class="alert success" role="status">${this.successMessage}</div>`
                        : ""}

                    <div class="field">
                        <label for="username">Tên người dùng</label>
                        <input
                            id="username"
                            type="text"
                            placeholder="Ví dụ: nguyenvana"
                            autocomplete="username"
                            .value=${this.username}
                            @input=${(e: Event) => (this.username = (e.target as HTMLInputElement).value)}
                        />
                    </div>

                    <div class="field">
                        <label for="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="ten@gmail.com"
                            autocomplete="email"
                            .value=${this.email}
                            @input=${(e: Event) => (this.email = (e.target as HTMLInputElement).value)}
                        />
                    </div>

                    <div class="field">
                        <label for="password">Mật khẩu</label>
                        <div class="input-wrap">
                            <input
                                id="password"
                                class="has-toggle"
                                type=${this.showPassword ? "text" : "password"}
                                placeholder="Tạo mật khẩu"
                                autocomplete="new-password"
                                .value=${this.password}
                                @input=${(e: Event) => (this.password = (e.target as HTMLInputElement).value)}
                            />
                            <button
                                type="button"
                                class="toggle"
                                aria-label=${this.showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                                @click=${() => (this.showPassword = !this.showPassword)}
                            >${this.showPassword ? eyeOff : eyeOpen}</button>
                        </div>
                        <ul class="rules">
                            ${passwordRules.map((rule) => html`
                                <li class=${rule.test(this.password) ? "ok" : ""}>
                                    <span>${rule.test(this.password) ? "✓" : "○"}</span>${rule.label}
                                </li>
                            `)}
                        </ul>
                    </div>

                    <div class="field">
                        <label for="confirm">Xác nhận mật khẩu</label>
                        <input
                            id="confirm"
                            type=${this.showPassword ? "text" : "password"}
                            placeholder="Nhập lại mật khẩu"
                            autocomplete="new-password"
                            .value=${this.confirmPassword}
                            @input=${(e: Event) => (this.confirmPassword = (e.target as HTMLInputElement).value)}
                        />
                        ${confirmTyped
                            ? html`<p class="hint ${matches ? "ok" : "bad"}">
                                ${matches ? "✓ Mật khẩu khớp" : "Mật khẩu xác nhận chưa khớp"}
                            </p>`
                            : ""}
                    </div>

                    <button class="submit" type="submit" ?disabled=${this.loading || !!this.successMessage}>
                        ${this.loading ? "Đang tạo tài khoản…" : "Đăng ký"}
                    </button>
                </form>

                <p class="footer">Đã có tài khoản? <a href="/sign-in">Đăng nhập</a></p>
                <a class="back" href="/">← Về trang chat</a>
            </div>
        `;
    }
}
