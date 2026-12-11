"use client"

import { Toaster as Sonner, ToasterProps } from "sonner"

// Noctra is forced-dark (html.dark, no ThemeProvider) — pass theme="dark"
// directly so toasts can't flash with the OS light theme.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
