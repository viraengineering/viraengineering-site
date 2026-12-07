import { demo } from "@/content/aplant";
import { TunnelDemo } from "./TunnelDemo";
import { HeadRow, Rise, Section } from "./ui";

/** The interactive tunnel, on navy: one decision, and every sign, signal and fan follows. On the Aplant overview. */
export function DemoSection({ id = "demo" }) {
  return (
    <Section id={id} tone="navy" rule aria-labelledby={`${id}-title`}>
      <HeadRow tone="navy" id={`${id}-title`} lines={demo.title}>
        {demo.lede}
      </HeadRow>
      <Rise className="mt-12 lg:mt-16">
        <TunnelDemo />
      </Rise>
    </Section>
  );
}
