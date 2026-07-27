import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "./firebase.js";

const ADMINS_COLLECTION = "admins";

/**
 * Fetch all admin documents.
 * @returns {Promise<Array<{id: string, role: string}>>}
 */
export async function fetchAdmins() {
  const q = query(collection(db, ADMINS_COLLECTION), orderBy("role"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Add or update an admin role.
 * @param {string} userId
 * @param {string} role
 */
export async function setAdminRole(userId, role) {
  if (!userId || !role) throw new Error("معرّف المستخدم والدور مطلوبان");
  await setDoc(doc(db, ADMINS_COLLECTION, userId), { role }, { merge: true });
}

/**
 * Remove an admin.
 * @param {string} userId
 */
export async function removeAdmin(userId) {
  if (!userId) throw new Error("معرّف المستخدم مطلوب");
  await deleteDoc(doc(db, ADMINS_COLLECTION, userId));
}
