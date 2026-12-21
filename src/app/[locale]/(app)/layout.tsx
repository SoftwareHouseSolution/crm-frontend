import { AppShell } from "@/components/app/shell";

export default function SignedInLayout({ children }: LayoutProps<"/[locale]">) {
  return <AppShell>{children}</AppShell>;
}
