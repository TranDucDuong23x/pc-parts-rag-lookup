import { html } from 'lit';
import type { RouteConfig } from '@lit-labs/router';

export const routes: RouteConfig[] = [
    {
        path: '/',
        render: () => html`<chat-frame></chat-frame>`,
    },
    {
        path: '/app',
        render: () => html`<chat-frame></chat-frame>`,
    },
    {
        path: '/sign-in',
        render: () => html`<sign-in></sign-in>`,
    },
    {
        path: '/sign-up',
        render: () => html`<sign-up></sign-up>`,
    },
];
