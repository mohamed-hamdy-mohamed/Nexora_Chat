import type { RouteObject } from "react-router";
import { SettingsPage } from "@/features/settings";
import { ChatLayout } from "./components/chat-layout";
import { ChatThreadPage } from "./pages";
import { chatPaths } from "./paths";

export const chatRoutes: RouteObject[] = [
  {
    element: <ChatLayout />,
    children: [
      { index: true, element: <ChatThreadPage /> },
      { path: chatPaths.conversationPath, element: <ChatThreadPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
];
