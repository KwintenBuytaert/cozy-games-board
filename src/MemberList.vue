<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { account, type Role } from './account'
import { db } from './firebase'

interface Member {
  id: string
  name: string
  email: string
  role: Role
}

const members = ref<Member[]>([])
const error = ref('')

// Requests first, then by name.
function order(a: Member, b: Member) {
  return (
    Number(b.role === 'pending') - Number(a.role === 'pending') || a.name.localeCompare(b.name)
  )
}

const stop = onSnapshot(
  collection(db, 'members'),
  (snapshot) => {
    members.value = snapshot.docs
      .map((entry) => ({ id: entry.id, ...entry.data() }) as Member)
      .sort(order)
  },
  (reason) => {
    console.error('Could not load the players', reason)
    error.value = 'The player list could not be loaded.'
  },
)
onUnmounted(stop)

async function setRole(member: Member, role: Role) {
  error.value = ''
  try {
    await updateDoc(doc(db, 'members', member.id), { role })
  } catch (reason) {
    console.error('Could not change the role', reason)
    error.value = `Access for ${member.name || member.email} could not be changed.`
  }
}
</script>

<template>
  <section>
    <h2>Players</h2>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <ul>
      <li v-for="member in members" :key="member.id">
        <div class="who">
          <strong>{{ member.name || member.email }}</strong>
          <span>{{ member.email }}</span>
        </div>
        <span v-if="member.role === 'admin'" class="role">
          {{ member.id === account.uid ? 'Admin (you)' : 'Admin' }}
        </span>
        <button v-else-if="member.role === 'pending'" @click="setRole(member, 'player')">
          Approve
        </button>
        <button v-else class="quiet" @click="setRole(member, 'pending')">Remove access</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
section {
  margin-top: 2.5rem;
}

h2 {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 0;
  border-top: 1px solid var(--line);
}

.who {
  min-width: 0;
}

.who strong,
.who span {
  display: block;
  overflow-wrap: anywhere;
}

.who span,
.role {
  color: var(--muted);
  font-size: 0.9rem;
}

button,
.role {
  flex-shrink: 0;
}
</style>
