import { useAtom } from '@stateloom/react/atom';
import { useSignal } from '@stateloom/react';
import { nameAtom, ageAtom, summaryAtom } from '../state/profile.js';

/**
 * User profile component demonstrating useAtom and derived atoms.
 */
export function UserProfile() {
  const [name, setName] = useAtom(nameAtom);
  const [age, setAge] = useAtom(ageAtom);
  const summary = useSignal(summaryAtom);

  return (
    <section>
      <h2>User Profile (useAtom + Derived)</h2>
      <div className="profile-field">
        <label>Name:</label>
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </div>
      <div className="profile-field">
        <label>Age:</label>
        <input
          type="number"
          value={age}
          onChange={(e) => {
            const n = parseInt(e.target.value, 10);
            if (!Number.isNaN(n)) setAge(n);
          }}
        />
      </div>
      <p>
        Summary: <strong>{summary}</strong>
      </p>
    </section>
  );
}
