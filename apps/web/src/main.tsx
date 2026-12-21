import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { LangProvider } from "./app/lang.tsx";
import { queryClient } from "./app/query.ts";
import { createRouter } from "./app/router.tsx";
import { ToastProvider } from "./components/Toast.tsx";
import "./styles/tokens.css";

const router = createRouter();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </LangProvider>
  </StrictMode>,
);
