// queueMicrotask is available in all modern JS runtimes (Node 11+, all browsers)
// but TypeScript only includes it in the DOM lib. Since core is runtime-agnostic
// and does not include the DOM lib, we declare it here.
declare function queueMicrotask(callback: () => void): void;
