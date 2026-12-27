'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PREVIEW_CONNECT, PREVIEW_SHELL } from './project-preview-shell';

export type PreviewWidth = 320 | 360 | 960;
type Props = { width: PreviewWidth; html: string; title: string };

export function ProjectViewport({ width, html, title }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const active = useRef<MessagePort | null>(null);
  const sequence = useRef(0);
  const [port, setPort] = useState<MessagePort | null>(null);
  const revision = useMemo(() => ({ html, port }), [html, port]);
  const [shown, setShown] = useState<typeof revision | null>(null);

  // A sandboxed srcdoc has an opaque origin. Transfer only the connection
  // signal via '*'. No game-wide message listener or same-origin permission.
  function connect(target: Window | null) {
    if (!target) return;
    active.current?.close();
    const { port1, port2 } = new MessageChannel();
    active.current = port1;
    port1.addEventListener('message', event => {
      if (active.current === port1 && event.data === 0) setPort(port1);
    }, { once: true });
    port1.start();
    target.postMessage(PREVIEW_CONNECT, '*', [port2]);
  }

  useLayoutEffect(() => () => {
    active.current?.close();
    active.current = null;
  }, []);

  useLayoutEffect(() => {
    const { port, html } = revision;
    if (!port || port !== active.current) return;
    const id = ++sequence.current;
    // A quick undo can have identical HTML to a previously acknowledged edit.
    // Only the latest acknowledgement may mark the preview ready.
    const acknowledge = (event: MessageEvent<unknown>) => {
      if (event.data === id && port === active.current) setShown(revision);
    };
    port.addEventListener('message', acknowledge);
    port.postMessage({ id, html });
    return () => port.removeEventListener('message', acknowledge);
  }, [revision]);

  useLayoutEffect(() => {
    const host = viewport.current;
    if (!host) return;
    const fit = () => {
      if (host.clientWidth > 0) {
        host.style.setProperty('--project-scale', String(Math.min(1, host.clientWidth / width)));
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div ref={viewport} className="authored-preview-viewport" style={{ width: width + 2 }}
      aria-busy={shown !== revision}>
      <iframe title={title} data-testid="project-preview" sandbox="allow-scripts allow-forms"
        srcDoc={PREVIEW_SHELL} style={{ width, minWidth: width }}
        onLoad={event => connect(event.currentTarget.contentWindow)} />
    </div>
  );
}
