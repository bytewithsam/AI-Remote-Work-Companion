import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-indigo-700"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

export function FormattedAiContent({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
      {blocks.map((block, blockIdx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const codeBody = block.replace(/^```[a-zA-Z]*\n?/, "").replace(/```$/, "");
          return (
            <pre
              key={blockIdx}
              className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }

        const lines = block.split("\n");
        const elements: ReactNode[] = [];
        let listItems: string[] = [];
        let orderedItems: string[] = [];

        const flushLists = (keyPrefix: string) => {
          if (listItems.length > 0) {
            elements.push(
              <ul key={`${keyPrefix}-ul`} className="list-disc space-y-1 pl-5">
                {listItems.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ul>
            );
            listItems = [];
          }
          if (orderedItems.length > 0) {
            elements.push(
              <ol key={`${keyPrefix}-ol`} className="list-decimal space-y-1 pl-5">
                {orderedItems.map((item, idx) => (
                  <li key={idx}>{renderInline(item)}</li>
                ))}
              </ol>
            );
            orderedItems = [];
          }
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          const key = `${blockIdx}-${lineIdx}`;

          if (!line) {
            flushLists(key);
            return;
          }

          if (line.startsWith("### ")) {
            flushLists(key);
            elements.push(
              <h4 key={key} className="pt-1 font-display text-sm font-bold text-slate-900">
                {renderInline(line.slice(4))}
              </h4>
            );
            return;
          }

          if (line.startsWith("## ") || line.startsWith("# ")) {
            flushLists(key);
            const headingText = line.replace(/^#{1,2}\s+/, "");
            elements.push(
              <h3 key={key} className="pt-1 font-display text-base font-bold text-slate-900">
                {renderInline(headingText)}
              </h3>
            );
            return;
          }

          if (/^[-*]\s+/.test(line)) {
            if (orderedItems.length > 0) flushLists(key);
            listItems.push(line.replace(/^[-*]\s+/, ""));
            return;
          }

          if (/^\d+\.\s+/.test(line)) {
            if (listItems.length > 0) flushLists(key);
            orderedItems.push(line.replace(/^\d+\.\s+/, ""));
            return;
          }

          flushLists(key);
          elements.push(<p key={key}>{renderInline(line)}</p>);
        });

        flushLists(`${blockIdx}-end`);
        return (
          <div key={blockIdx} className="space-y-2">
            {elements}
          </div>
        );
      })}
    </div>
  );
}
