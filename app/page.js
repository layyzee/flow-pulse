export const metadata = {
  title: "Flow Pulse — find the wait in your delivery flow",
  description:
    "DORA metrics and stage-by-stage lead time that name the bottleneck first. Sample data labelled; your CSV never leaves your browser. By Balaji Palani.",
  openGraph: {
    title: "Flow Pulse — find the wait in your delivery flow",
    description:
      "DORA metrics and stage-by-stage lead time that name the bottleneck first. Sample data labelled; your CSV never leaves your browser.",
    url: "https://flow-pulse-one.vercel.app",
    siteName: "Flow Pulse",
    type: "website",
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: "Flow Pulse — find the wait in your delivery flow" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Flow Pulse — find the wait in your delivery flow",
    description: "DORA metrics and stage-by-stage lead time that name the bottleneck first.",
    images: ["/og.svg"],
  },
  icons: { icon: "/favicon.svg" },
};

export default function Page() {
  return (
    <iframe
      src="/flow.html"
      title="Flow Pulse"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0 }}
    />
  );
}
