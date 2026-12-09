const API_BASE_URL: string = ((import.meta as any).env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export interface ChatItem {
    question: string;
    answer: string;
}

export interface Conversation {
    id: string;
    title: string;
    items: ChatItem[];
    updatedAt: number;
}

export interface ConversationSummary {
    id: string;
    title: string;
    created_at: string | null;
    updated_at: string | null;
}

function getStoredToken(key: string): string | null {
    const stored = localStorage.getItem(key);
    if (stored?.startsWith("b'") && stored.endsWith("'")) {
        const token = stored.slice(2, -1);
        localStorage.setItem(key, token);
        return token;
    }
    return stored;
}

function getToken(): string | null {
    return getStoredToken('access_token');
}

function isAuthenticated(): boolean {
    return Boolean(getToken());
}

function authHeaders(): Record<string, string> {
    const token = getToken();
    if (!token) return { 'Content-Type': 'application/json' };
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
    };
}

async function refreshAccessToken(): Promise<string | null> {
    const refreshToken = getStoredToken('refresh_token');
    const headers: Record<string, string> = {};
    if (refreshToken) headers.Authorization = `Bearer ${refreshToken}`;

    const response = await fetch(`${API_BASE_URL}/api/refresh`, {
        method: 'POST',
        headers,
        credentials: 'include',
    });
    if (!response.ok) return null;

    const json = await response.json();
    if (typeof json.access_token !== 'string' || !json.access_token) {
        throw new Error('Phản hồi làm mới phiên đăng nhập không hợp lệ.');
    }

    localStorage.setItem('access_token', json.access_token);
    if (typeof json.refresh_token === 'string' && json.refresh_token) {
        localStorage.setItem('refresh_token', json.refresh_token);
    }
    return json.access_token;
}

export async function restoreSession(): Promise<boolean> {
    if (getToken() || (!localStorage.getItem('user_email') && !localStorage.getItem('refresh_token'))) {
        return isAuthenticated();
    }
    return Boolean(await refreshAccessToken());
}

export async function logout(): Promise<void> {
    const token = getToken();
    if (!token) {
        throw new Error('Không tìm thấy access token để đăng xuất.');
    }

    const response = await fetch(`${API_BASE_URL}/api/logout`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ refresh_token: getStoredToken('refresh_token') }),
        credentials: 'include',
    });
    if (!response.ok) {
        throw new Error(`Không thể đăng xuất (HTTP ${response.status}).`);
    }
}

export async function fetchWithAuth(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(authHeaders());
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    const response = await fetch(url, {
        ...init,
        headers,
        credentials: 'include',
    });
    if (response.status !== 401 || !isAuthenticated()) return response;

    const token = await refreshAccessToken();
    if (!token) return response;

    headers.set('Authorization', `Bearer ${token}`);
    return fetch(url, {
        ...init,
        headers,
        credentials: 'include',
    });
}

export async function fetchConversations(): Promise<ConversationSummary[]> {
    if (!isAuthenticated()) return [];
    const res = await fetchWithAuth(`${API_BASE_URL}/api/conversations`);
    if (!res.ok) {
        throw new Error(`Không thể tải lịch sử hội thoại (HTTP ${res.status}).`);
    }
    const json = await res.json();
    if (!Array.isArray(json.data)) {
        throw new Error('Dữ liệu lịch sử hội thoại từ máy chủ không hợp lệ.');
    }
    return json.data as ConversationSummary[];
}

export async function fetchMessages(conversationId: string): Promise<{ title: string; items: ChatItem[] } | null> {
    if (!isAuthenticated()) return null;
    try {
        const res = await fetchWithAuth(`${API_BASE_URL}/api/conversations/${conversationId}/messages`);
        if (!res.ok) return null;
        const json = await res.json();
        const data = json.data;
        if (!data || !Array.isArray(data.messages)) return null;

        const items: ChatItem[] = [];
        const msgs: { role: string; content: string }[] = data.messages;
        for (let i = 0; i < msgs.length; i++) {
            if (msgs[i].role === 'user') {
                const userMsg = msgs[i].content;
                const assistantMsg = (i + 1 < msgs.length && msgs[i + 1].role === 'assistant')
                    ? msgs[i + 1].content
                    : '';
                items.push({ question: userMsg, answer: assistantMsg });
                if (i + 1 < msgs.length && msgs[i + 1].role === 'assistant') {
                    i++;
                }
            }
        }
        return { title: data.title, items };
    } catch {
        return null;
    }
}

export async function deleteConversation(conversationId: string): Promise<boolean> {
    if (!isAuthenticated()) return false;
    try {
        const res = await fetchWithAuth(`${API_BASE_URL}/api/conversations/${conversationId}`, {
            method: 'DELETE',
        });
        return res.ok;
    } catch {
        return false;
    }
}

export function makeTitle(firstQuestion: string): string {
    const text = firstQuestion.trim().replace(/\s+/g, ' ');
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}
