import { DocumentView } from "@/components/document-view";
import "../documents.css";
export const metadata = {
  title: "Document verification",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page() {
  return <DocumentView verify />;
}
