import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  setLogLevel,
} from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

const PROJECT_ID = 'demo-habitflow-rules-test';
const RULES_PATH = resolve(process.cwd(), 'firestore.rules');

let testEnv: RulesTestEnvironment;

function parseHostAndPort(): { host: string; port: number } {
  const hostEnv = process.env.FIRESTORE_EMULATOR_HOST;
  if (hostEnv && hostEnv.includes(':')) {
    const [host, portStr] = hostEnv.split(':');
    const port = Number(portStr);
    if (host && Number.isFinite(port)) {
      return { host, port };
    }
  }
  return { host: '127.0.0.1', port: 8080 };
}

describe('HabitFlow Firestore Security Rules', () => {
  beforeAll(async () => {
    setLogLevel('error');
    const { host, port } = parseHostAndPort();
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync(RULES_PATH, 'utf8'),
        host,
        port,
      },
    });
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  it('1. User A can read/write their own /users/UserA data', async () => {
    const dbA = testEnv.authenticatedContext('userA').firestore();

    await assertSucceeds(
      setDoc(doc(dbA, 'users', 'userA'), {
        uid: 'userA',
        displayName: 'User A',
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );
    await assertSucceeds(
      setDoc(doc(dbA, 'users', 'userA', 'habits', 'habit_1'), {
        id: 'habit_1',
        userId: 'userA',
        name: 'Drink Water',
      })
    );
    await assertSucceeds(
      setDoc(doc(dbA, 'users', 'userA', 'completions', 'habit_1_2026-12-01'), {
        habitId: 'habit_1',
        date: '2026-12-01',
        completed: true,
        value: 1,
      })
    );

    await assertSucceeds(getDoc(doc(dbA, 'users', 'userA')));
    await assertSucceeds(getDoc(doc(dbA, 'users', 'userA', 'habits', 'habit_1')));
    await assertSucceeds(
      getDoc(doc(dbA, 'users', 'userA', 'completions', 'habit_1_2026-12-01'))
    );
  });

  it("2. User A cannot read User B's /users/UserB/habits", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'users', 'userB', 'habits', 'habit_b1'), {
        id: 'habit_b1',
        userId: 'userB',
        name: 'Private Habit B',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();
    await assertFails(getDoc(doc(dbA, 'users', 'userB', 'habits', 'habit_b1')));
    await assertFails(getDocs(collection(dbA, 'users', 'userB', 'habits')));
  });

  it("3. User A cannot write User B's private habits/completions", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'users', 'userB', 'habits', 'habit_b1'), {
        id: 'habit_b1',
        userId: 'userB',
        name: 'Private Habit B',
      });
      await setDoc(
        doc(adminDb, 'users', 'userB', 'completions', 'habit_b1_2026-12-01'),
        {
          habitId: 'habit_b1',
          date: '2026-12-01',
          completed: true,
          value: 1,
        }
      );
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();

    await assertFails(
      setDoc(doc(dbA, 'users', 'userB', 'habits', 'habit_injected'), {
        id: 'habit_injected',
        userId: 'userB',
        name: 'Injected',
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'users', 'userB', 'habits', 'habit_b1'), {
        name: 'Tampered',
      })
    );
    await assertFails(
      setDoc(
        doc(dbA, 'users', 'userB', 'completions', 'habit_b1_2026-12-02'),
        {
          habitId: 'habit_b1',
          date: '2026-12-02',
          completed: true,
          value: 1,
        }
      )
    );
    await assertFails(
      deleteDoc(
        doc(dbA, 'users', 'userB', 'completions', 'habit_b1_2026-12-01')
      )
    );
  });

  it('4. User A cannot create a friendship directly with User B without a valid pending friend request', async () => {
    const dbA = testEnv.authenticatedContext('userA').firestore();

    // Case 4a: No friend request exists at all
    await assertFails(
      setDoc(doc(dbA, 'friendships', 'userA_userB'), {
        id: 'userA_userB',
        user1Id: 'userA',
        user2Id: 'userB',
        user1DisplayName: 'User A',
        user1PhotoURL: null,
        user2DisplayName: 'User B',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );

    // Case 4b: User A sent a request to User B, so User A is sender (not recipient) and cannot force-accept
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'friend_requests', 'userA_userB'), {
        id: 'userA_userB',
        fromUserId: 'userA',
        fromDisplayName: 'User A',
        fromPhotoURL: null,
        toUserId: 'userB',
        toDisplayName: 'User B',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    await assertFails(
      setDoc(doc(dbA, 'friendships', 'userA_userB'), {
        id: 'userA_userB',
        user1Id: 'userA',
        user2Id: 'userB',
        user1DisplayName: 'User A',
        user1PhotoURL: null,
        user2DisplayName: 'User B',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );
  });

  it('5. User B can accept a legitimate pending friend request', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'public_profiles', 'userB'), {
        uid: 'userB',
        displayName: 'User B',
        photoURL: null,
        profileVisibility: 'public',
        allowFriendRequests: true,
        allowFriendsToSeeProgress: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();
    const dbB = testEnv.authenticatedContext('userB').firestore();

    // User A sends a valid friend request to User B
    await assertSucceeds(
      setDoc(doc(dbA, 'friend_requests', 'userA_userB'), {
        id: 'userA_userB',
        fromUserId: 'userA',
        fromDisplayName: 'User A',
        fromPhotoURL: null,
        toUserId: 'userB',
        toDisplayName: 'User B',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      })
    );

    // User B accepts following the app flow: create friendship, then delete pending request
    await assertSucceeds(
      setDoc(doc(dbB, 'friendships', 'userA_userB'), {
        id: 'userA_userB',
        user1Id: 'userA',
        user2Id: 'userB',
        user1DisplayName: 'User A',
        user1PhotoURL: null,
        user2DisplayName: 'User B',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:05:00.000Z',
      })
    );
    await assertSucceeds(deleteDoc(doc(dbB, 'friend_requests', 'userA_userB')));
  });

  it("6. A user cannot modify another user's friend request fields such as fromUserId/toUserId", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'friend_requests', 'userA_userB'), {
        id: 'userA_userB',
        fromUserId: 'userA',
        fromDisplayName: 'User A',
        fromPhotoURL: null,
        toUserId: 'userB',
        toDisplayName: 'User B',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();
    const dbB = testEnv.authenticatedContext('userB').firestore();
    const dbC = testEnv.authenticatedContext('userC').firestore();

    // Sender cannot tamper with toUserId or status
    await assertFails(
      updateDoc(doc(dbA, 'friend_requests', 'userA_userB'), {
        toUserId: 'userC',
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'friend_requests', 'userA_userB'), {
        status: 'accepted',
        updatedAt: '2026-12-01T00:05:00.000Z',
      })
    );

    // Recipient cannot tamper with fromUserId or toUserId
    await assertFails(
      updateDoc(doc(dbB, 'friend_requests', 'userA_userB'), {
        fromUserId: 'userC',
        status: 'accepted',
        updatedAt: '2026-12-01T00:05:00.000Z',
      })
    );

    // Third party cannot modify the request at all
    await assertFails(
      updateDoc(doc(dbC, 'friend_requests', 'userA_userB'), {
        status: 'declined',
        updatedAt: '2026-12-01T00:05:00.000Z',
      })
    );
  });

  it('7. A user cannot create a friend request when the recipient has disabled friend requests', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'public_profiles', 'userB'), {
        uid: 'userB',
        displayName: 'User B',
        photoURL: null,
        profileVisibility: 'public',
        allowFriendRequests: false,
        allowFriendsToSeeProgress: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();
    await assertFails(
      setDoc(doc(dbA, 'friend_requests', 'userA_userB'), {
        id: 'userA_userB',
        fromUserId: 'userA',
        fromDisplayName: 'User A',
        fromPhotoURL: null,
        toUserId: 'userB',
        toDisplayName: 'User B',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      })
    );
  });

  it('8. A user cannot create a friendship with themselves', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'friend_requests', 'userA_userA'), {
        id: 'userA_userA',
        fromUserId: 'userA',
        fromDisplayName: 'User A',
        fromPhotoURL: null,
        toUserId: 'userA',
        toDisplayName: 'User A',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();
    await assertFails(
      setDoc(doc(dbA, 'friendships', 'userA_userA'), {
        id: 'userA_userA',
        user1Id: 'userA',
        user2Id: 'userA',
        user1DisplayName: 'User A',
        user1PhotoURL: null,
        user2DisplayName: 'User A',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );
  });

  it('9. Friendship IDs must follow the deterministic sorted format', async () => {
    // User B sends a pending request to User A ('userA' < 'userB')
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, 'friend_requests', 'userB_userA'), {
        id: 'userB_userA',
        fromUserId: 'userB',
        fromDisplayName: 'User B',
        fromPhotoURL: null,
        toUserId: 'userA',
        toDisplayName: 'User A',
        toPhotoURL: null,
        status: 'pending',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    });

    const dbA = testEnv.authenticatedContext('userA').firestore();

    // Unsorted ID 'userB_userA' must fail
    await assertFails(
      setDoc(doc(dbA, 'friendships', 'userB_userA'), {
        id: 'userB_userA',
        user1Id: 'userB',
        user2Id: 'userA',
        user1DisplayName: 'User B',
        user1PhotoURL: null,
        user2DisplayName: 'User A',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );

    // Deterministic sorted ID 'userA_userB' must succeed
    await assertSucceeds(
      setDoc(doc(dbA, 'friendships', 'userA_userB'), {
        id: 'userA_userB',
        user1Id: 'userB',
        user2Id: 'userA',
        user1DisplayName: 'User B',
        user1PhotoURL: null,
        user2DisplayName: 'User A',
        user2PhotoURL: null,
        createdAt: '2026-12-01T00:00:00.000Z',
      })
    );
  });
});
