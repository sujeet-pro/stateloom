import { useSignal } from '@stateloom/solid';
import { firstName, lastName, age, fullName, userSummary } from '../stores/user-atoms';

export function UserProfile() {
  const firstNameVal = useSignal(firstName);
  const lastNameVal = useSignal(lastName);
  const ageVal = useSignal(age);
  const fullNameVal = useSignal(fullName);
  const summaryVal = useSignal(userSummary);

  return (
    <div class="card">
      <h2>User Profile (atoms + derived)</h2>
      <div class="form-group">
        <label>
          First name:
          <input
            value={firstNameVal()}
            onInput={(e) => {
              firstName.set(e.currentTarget.value);
            }}
          />
        </label>
        <label>
          Last name:
          <input
            value={lastNameVal()}
            onInput={(e) => {
              lastName.set(e.currentTarget.value);
            }}
          />
        </label>
        <label>
          Age:
          <input
            type="number"
            value={ageVal()}
            onInput={(e) => {
              age.set(Number(e.currentTarget.value));
            }}
          />
        </label>
      </div>
      <p>
        Full name: <strong>{fullNameVal()}</strong>
      </p>
      <p>
        Summary: <em>{summaryVal()}</em>
      </p>
    </div>
  );
}
