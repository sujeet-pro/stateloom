// These globals are available in all modern JS runtimes (Node, browsers, Deno, Bun)
// but TypeScript only includes them in the DOM lib. Since testing is runtime-agnostic
// and does not include the DOM lib, we declare them here.
declare function queueMicrotask(callback: () => void): void;
declare function setTimeout(callback: (...args: unknown[]) => void, ms?: number): number;
declare function clearTimeout(id: number | undefined): void;
