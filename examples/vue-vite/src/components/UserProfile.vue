<script setup lang="ts">
import { useSignal } from '@stateloom/vue';
import { firstName, lastName, age, fullName, userSummary } from '../stores/user-atoms';

const firstNameRef = useSignal(firstName);
const lastNameRef = useSignal(lastName);
const ageRef = useSignal(age);
const fullNameRef = useSignal(fullName);
const summaryRef = useSignal(userSummary);

function updateFirstName(e: Event) {
  firstName.set((e.target as HTMLInputElement).value);
}

function updateLastName(e: Event) {
  lastName.set((e.target as HTMLInputElement).value);
}

function updateAge(e: Event) {
  age.set(Number((e.target as HTMLInputElement).value));
}
</script>

<template>
  <div class="card">
    <h2>User Profile (atoms + derived)</h2>
    <div class="form-group">
      <label>
        First name:
        <input :value="firstNameRef" @input="updateFirstName" />
      </label>
      <label>
        Last name:
        <input :value="lastNameRef" @input="updateLastName" />
      </label>
      <label>
        Age:
        <input type="number" :value="ageRef" @input="updateAge" />
      </label>
    </div>
    <p>
      Full name: <strong>{{ fullNameRef }}</strong>
    </p>
    <p>
      Summary: <em>{{ summaryRef }}</em>
    </p>
  </div>
</template>
