<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { account, type Role } from './account'
import PageHeader from './components/PageHeader.vue'
import { db } from './firebase'
import { compareNames } from './format'
import { text } from './text'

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
  return Number(b.role === 'pending') - Number(a.role === 'pending') || compareNames(a.name, b.name)
}

const stop = onSnapshot(
  collection(db, 'members'),
  (snapshot) => {
    members.value = snapshot.docs
      .map((entry) => ({ id: entry.id, ...entry.data() }) as Member)
      .sort(order)
  },
  (reason) => {
    console.error('Could not load the accounts', reason)
    error.value = text.admin.loadFailed
  },
)
onUnmounted(stop)

async function setRole(member: Member, role: Role) {
  error.value = ''
  try {
    await updateDoc(doc(db, 'members', member.id), { role })
  } catch (reason) {
    console.error('Could not change the role', reason)
    error.value = text.admin.changeFailed(member.name || member.email)
  }
}
</script>

<template>
  <PageHeader :title="text.admin.title" />
  <section class="stack">
    <h2>{{ text.admin.accounts }}</h2>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <ul class="stack">
      <li v-for="member in members" :key="member.id" class="card">
        <div class="who">
          <strong>{{ member.name || member.email }}</strong>
          <span class="small">{{ member.email }}</span>
        </div>
        <span v-if="member.role === 'admin'" class="small">
          {{ member.id === account.uid ? text.admin.adminYou : text.admin.admin }}
        </span>
        <button v-else-if="member.role === 'pending'" @click="setRole(member, 'player')">
          {{ text.admin.approve }}
        </button>
        <button v-else class="quiet" @click="setRole(member, 'pending')">
          {{ text.admin.revoke }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.who {
  flex: 1 1 10rem;
  min-width: 0;
}

.who strong,
.who span {
  display: block;
  overflow-wrap: anywhere;
}

.who strong {
  font-weight: 600;
}
</style>
