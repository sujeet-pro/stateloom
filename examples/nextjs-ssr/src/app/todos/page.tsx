import { TodoList } from '@/components/TodoList';

export default function TodosPage() {
  return (
    <div>
      <p style={{ color: '#666', marginBottom: '1rem' }}>
        Demonstrates <code>useStore</code> with the store paradigm and persist middleware. State is
        managed client-side with memory-backed persistence.
      </p>
      <TodoList />
    </div>
  );
}
