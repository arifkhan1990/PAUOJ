import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

const FALLBACK_IMAGE_ALT = "Image";

const HEADING_ANCHOR_CLASS =
  "scroll-mt-[calc(var(--lesson-header-bottom,0px)_+_1rem)]";

/**
 * The system-design lesson diagrams are light SVGs. Framing them as a white
 * inset panel keeps them readable in dark mode instead of looking like a
 * broken light block; the soft padding acts as a mat around the diagram.
 */
const SYSTEM_DESIGN_FIGURE_CLASS =
  "my-2 block rounded-lg border border-border bg-white p-1 shadow-xs dark:border-white/15";

/** Same id scheme as `extractMarkdownHeadings`: prefix + 1-based source line. */
function headingIdFromNode(
  prefix: string | undefined,
  node: unknown,
): string | undefined {
  if (!prefix) return undefined;
  const start = (
    node as { position?: { start?: { line?: number } } } | undefined
  )?.position?.start;
  return typeof start?.line === "number" ? `${prefix}-${start.line}` : undefined;
}

export function Markdown({
  children,
  className,
  lang,
  headingIdPrefix,
}: {
  children: string;
  className?: string;
  lang?: string;
  headingIdPrefix?: string;
}) {
  return (
    <div className={cn("prose-pauoj", className)} lang={lang}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ node, children: headingChildren, ...props }) => {
            const id = headingIdFromNode(headingIdPrefix, node);
            return (
              <h2
                {...props}
                id={id}
                className={cn(id ? HEADING_ANCHOR_CLASS : undefined, props.className)}
              >
                {headingChildren}
              </h2>
            );
          },
          h3: ({ node, children: headingChildren, ...props }) => {
            const id = headingIdFromNode(headingIdPrefix, node);
            return (
              <h3
                {...props}
                id={id}
                className={cn(id ? HEADING_ANCHOR_CLASS : undefined, props.className)}
              >
                {headingChildren}
              </h3>
            );
          },
          a: ({ href, children: linkChildren, ...props }) => {
            const external = href?.startsWith("http");
            return (
              <a
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer noopener" : undefined}
                {...props}
              >
                {linkChildren}
              </a>
            );
          },
          img: ({ alt, ...props }) => {
            if (!props.src) return null;
            // System-design lesson diagrams are all 1000x420. Declaring the
            // intrinsic size reserves the box before the lazy image loads, so
            // the long Bangla lesson does not shift when the diagram appears.
            const isSystemDesignDiagram =
              typeof props.src === "string" &&
              props.src.startsWith("/learning/system-design/");
            const image = (
              // eslint-disable-next-line @next/next/no-img-element -- Markdown images point at arbitrary remote hosts, so next/image cannot be configured for them.
              <img
                {...props}
                alt={alt?.trim() || FALLBACK_IMAGE_ALT}
                width={isSystemDesignDiagram ? 1000 : props.width}
                height={isSystemDesignDiagram ? 420 : props.height}
                className={cn("h-auto max-w-full", props.className)}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            );
            return isSystemDesignDiagram ? (
              <span className={SYSTEM_DESIGN_FIGURE_CLASS}>{image}</span>
            ) : (
              image
            );
          },
          table: ({ children: tableChildren, ...props }) => (
            <div
              className="overflow-x-auto rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              tabIndex={0}
            >
              <table {...props}>{tableChildren}</table>
            </div>
          ),
          pre: ({ children: codeChildren, ...props }) => (
            <pre
              {...props}
              tabIndex={0}
              className={cn(
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                props.className,
              )}
            >
              {codeChildren}
            </pre>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
