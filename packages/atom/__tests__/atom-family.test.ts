import { describe, it, expect } from 'vitest';
import { atom, atomFamily, derived } from '../src/index.js';

describe('atomFamily', () => {
  it('creates unique atoms for different parameters', () => {
    const counter = atomFamily((_id: string) => atom(0));

    const a = counter('a');
    const b = counter('b');

    a.set(10);
    b.set(20);

    expect(a.get()).toBe(10);
    expect(b.get()).toBe(20);
  });

  it('returns same atom for same parameter (memoized)', () => {
    const counter = atomFamily((_id: string) => atom(0));

    const first = counter('x');
    const second = counter('x');

    expect(first).toBe(second);
  });

  it('factory is called at most once per parameter', () => {
    let callCount = 0;
    const counter = atomFamily((_id: string) => {
      callCount++;
      return atom(0);
    });

    counter('a');
    counter('a');
    counter('a');

    expect(callCount).toBe(1);
  });

  it('works with numeric keys', () => {
    const counter = atomFamily((id: number) => atom(id * 10));

    expect(counter(1).get()).toBe(10);
    expect(counter(2).get()).toBe(20);
    expect(counter(1).get()).toBe(10);
  });

  it('works with complex atom factories', () => {
    type Todo = {
      id: string;
      text: string;
      done: boolean;
    };

    const todoAtom = atomFamily((id: string) => atom<Todo>({ id, text: '', done: false }));

    const todo1 = todoAtom('todo-1');
    expect(todo1.get()).toEqual({ id: 'todo-1', text: '', done: false });

    todo1.set({ id: 'todo-1', text: 'Buy milk', done: false });
    expect(todo1.get().text).toBe('Buy milk');

    const todo2 = todoAtom('todo-2');
    expect(todo2.get().id).toBe('todo-2');
  });

  it('can be used with derived atoms', () => {
    const counter = atomFamily((_id: string) => atom(0));
    const doubled = atomFamily((id: string) => derived((get) => get(counter(id)) * 2));

    counter('a').set(5);
    expect(doubled('a').get()).toBe(10);
  });

  it('remove() evicts a cached atom', () => {
    let callCount = 0;
    const counter = atomFamily((_id: string) => {
      callCount++;
      return atom(0);
    });

    counter('a');
    expect(callCount).toBe(1);

    counter.remove('a');
    counter('a');
    expect(callCount).toBe(2);
  });

  it('remove() returns true when entry existed', () => {
    const counter = atomFamily((_id: string) => atom(0));

    counter('a');
    expect(counter.remove('a')).toBe(true);
    expect(counter.remove('a')).toBe(false);
  });

  it('remove() returns false for non-existent key', () => {
    const counter = atomFamily((_id: string) => atom(0));
    expect(counter.remove('nonexistent')).toBe(false);
  });
});
