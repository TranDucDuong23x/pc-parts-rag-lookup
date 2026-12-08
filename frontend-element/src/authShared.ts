import { css } from 'lit';

export const API_BASE_URL: string = ((import.meta as any).env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export const passwordRules = [
    { key: 'length', label: 'Ít nhất 8 ký tự', test: (v: string) => v.length >= 8 },
    { key: 'letter', label: 'Có chữ cái', test: (v: string) => /[A-Za-z]/.test(v) },
    { key: 'number', label: 'Có chữ số', test: (v: string) => /[0-9]/.test(v) },
    { key: 'special', label: 'Có ký tự đặc biệt (ví dụ @ # $ !)', test: (v: string) => /[^A-Za-z0-9\s]/.test(v) },
];

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function formatAuthError(status: number, detail: unknown): string {
    if (typeof detail === 'string') {
        if (detail === 'Email already exists') return 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.';
        if (detail === 'Invalid credentials') return 'Email hoặc mật khẩu không đúng.';
        return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { loc?: unknown[]; msg?: string };
        const field = String(first.loc?.[first.loc.length - 1] ?? '');
        switch (field) {
            case 'email':
                return 'Email không hợp lệ.';
            case 'user_name':
                return 'Tên người dùng chỉ gồm chữ cái và số, tối thiểu 3 ký tự.';
            case 'password':
                return 'Mật khẩu phải có ít nhất 8 ký tự, gồm chữ cái, chữ số và ký tự đặc biệt.';
            case 'confirm_password':
                return 'Mật khẩu xác nhận không hợp lệ.';
            default:
                if (first.msg?.includes('do not match')) return 'Mật khẩu xác nhận không khớp.';
                return 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.';
        }
    }
    if (status >= 500) return 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
    return 'Không thể xử lý yêu cầu. Vui lòng thử lại.';
}

export const authStyles = css`
    :host {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 24px;
        box-sizing: border-box;
        background: #f0f4f9;
        font-family: "Google Sans", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #1f1f1f;
    }
    * { box-sizing: border-box; }

    .card {
        width: min(440px, 100%);
        background: #ffffff;
        border-radius: 28px;
        padding: 40px 36px 32px;
        box-shadow: 0 1px 3px rgba(60, 64, 67, 0.15), 0 4px 12px rgba(60, 64, 67, 0.08);
    }
    .logo { width: 40px; height: 40px; margin: 0 auto 12px; display: block; }
    h1 { font-size: 26px; font-weight: 500; text-align: center; margin: 0 0 6px; }
    .subtitle { text-align: center; color: #5f6368; font-size: 15px; margin: 0 0 28px; }

    form { display: flex; flex-direction: column; gap: 16px; }
    .field { display: flex; flex-direction: column; gap: 6px; }
    label { font-size: 13px; font-weight: 500; color: #444746; }
    .input-wrap { position: relative; display: flex; }
    input {
        width: 100%;
        font: inherit;
        font-size: 16px;
        padding: 13px 14px;
        border: 1px solid #c4c7c5;
        border-radius: 12px;
        outline: none;
        background: #fff;
        color: #1f1f1f;
    }
    input:focus { border-color: #0b57d0; box-shadow: 0 0 0 1px #0b57d0; }
    input.has-toggle { padding-right: 48px; }
    .toggle {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        width: 36px;
        height: 36px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: #5f6368;
        cursor: pointer;
        display: grid;
        place-items: center;
    }
    .toggle:hover { background: #eef1f5; }

    .rules { list-style: none; margin: 2px 0 0; padding: 0; display: grid; gap: 4px; font-size: 13px; }
    .rules li { color: #5f6368; display: flex; align-items: center; gap: 6px; }
    .rules li.ok { color: #137333; }
    .hint { font-size: 13px; margin: 0; }
    .hint.ok { color: #137333; }
    .hint.bad { color: #b3261e; }

    .alert {
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 14px;
        line-height: 1.5;
    }
    .alert.error { background: #fce8e6; color: #a50e0e; }
    .alert.success { background: #e6f4ea; color: #137333; }

    button.submit {
        margin-top: 4px;
        height: 48px;
        border: none;
        border-radius: 24px;
        background: #0b57d0;
        color: #fff;
        font: inherit;
        font-size: 15px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.15s;
    }
    button.submit:hover:not(:disabled) { background: #0a4cb8; }
    button.submit:disabled { background: #a8c7fa; cursor: default; }

    .footer { text-align: center; font-size: 14px; color: #5f6368; margin: 24px 0 0; }
    .footer a, .back { color: #0b57d0; text-decoration: none; font-weight: 500; }
    .footer a:hover, .back:hover { text-decoration: underline; }
    .back { display: block; text-align: center; font-size: 13px; margin-top: 14px; }
`;
