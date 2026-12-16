// Ambient declarations for the Bun test runner (tests run with
// `bun test`, which provides these at runtime; this file only teaches
// the TypeScript checker their shape).
interface ImportMeta {
  dir: string;
}
declare module "bun:test" {
  export function describe(name: string, fn: () => void): void;
  export function test(name: string, fn: () => unknown, timeoutMs?: number): void;
  export function beforeAll(fn: () => unknown, timeoutMs?: number): void;
  export function afterAll(fn: () => unknown, timeoutMs?: number): void;
  export function expect(actual: unknown): {
    toBe(expected: unknown): void;
    toEqual(expected: unknown): void;
    toBeUndefined(): void;
    toBeGreaterThan(expected: number): void;
    toBeGreaterThanOrEqual(expected: number): void;
    toBeLessThan(expected: number): void;
    toBeNull(): void;
    toBeTruthy(): void;
    toContain(expected: unknown): void;
    not: { toContain(expected: unknown): void; toBe(expected: unknown): void; toBeNull(): void };
    rejects: { toThrow(expected?: string | RegExp): Promise<void> };
  };
}
