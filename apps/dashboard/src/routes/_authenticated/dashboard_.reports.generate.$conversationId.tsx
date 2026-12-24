import { createFileRoute } from '@tanstack/react-router';

/* A conversation's address. It draws nothing of its own: the chat is its parent's, and reads the id from here. */
export const Route = createFileRoute('/_authenticated/dashboard_/reports/generate/$conversationId')(
  {
    component: () => null,
  }
);
