import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./firebase.js";

let functionsInstance = null;
let gradeQuizCallable = null;

function getGradeQuizCallable() {
  if (!functionsInstance) {
    functionsInstance = getFunctions(app);
    gradeQuizCallable = httpsCallable(functionsInstance, "gradeQuiz");
  }
  return gradeQuizCallable;
}

export async function gradeQuizServer(payload) {
  const callable = getGradeQuizCallable();
  const response = await callable(payload);
  return response.data;
}
