import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { getProfile, saveProfile, uploadProfileMedia, removeProfileMedia } from "../api/profile";
import { getApiValidationErrorMessage } from "../api/errors";
import {
  createProfileEditor, changeProfileField, changeProfileMode, changeProfileSocial,
  buildProfileUpdate, applySavedProfile, applyMediaMutation, ProfileValidationError,
  type ProfileEditorState, type ProfileDraft, type ProfileMode, type ProfileMediaKind, type ProfileUpdate,
} from "../features/profile/profileState";
import { createProfileOperationGate, type ProfileOperation } from "../features/profile/profileOperations";

function profileError(error: unknown, fallback: string): string {
  if (error instanceof ProfileValidationError) return error.message;
  if (isAxiosError(error)) {
    return error.response?.status === 422 ? getApiValidationErrorMessage(error, fallback) : fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export function useProfileEditor(ownerId: number) {
  const [editor, setEditor] = useState<ProfileEditorState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [operation, setOperation] = useState<ProfileOperation | null>(null);
  const [gate] = useState(createProfileOperationGate);
  const mounted = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void getProfile(ownerId, controller.signal).then((snapshot) => {
      if (controller.signal.aborted) return;
      setEditor(createProfileEditor(snapshot));
      setLoadError(null);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setLoadError("Грешка при зареждане на профила.");
        setEditor(null);
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [ownerId, attempt]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      gate.cancel();
      toast.dismiss("profile-operation");
    };
  }, [gate]);

  function retryLoad() {
    setLoading(true);
    setLoadError(null);
    setAttempt((value) => value + 1);
  }

  function changeField<K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) {
    setEditor((current) => current ? changeProfileField(current, field, value) : null);
  }

  function changeMode(mode: ProfileMode) {
    setEditor((current) => current ? changeProfileMode(current, mode) : null);
  }

  function changeSocial(key: string, value: string) {
    setEditor((current) => current ? changeProfileSocial(current, key, value) : null);
  }

  async function save() {
    if (!mounted.current || !editor || gate.isBusy()) return;
    let payload: ProfileUpdate;
    try {
      payload = buildProfileUpdate(editor);
    } catch (error) {
      toast.error(profileError(error, "Провери полетата в профила."), { id: "profile-operation" });
      return;
    }
    if (Object.keys(payload).length === 0) {
      toast.success("Няма незаписани промени.", { id: "profile-operation" });
      return;
    }
    const task = gate.begin("save");
    if (!task) return;
    setOperation(task.kind);
    toast.loading("Записване...", { id: "profile-operation" });
    try {
      const result = await saveProfile(ownerId, editor.id, payload, task.controller.signal);
      if (!gate.isCurrent(task)) return;
      setEditor((current) => current ? applySavedProfile(current, editor.draft, result) : null);
      toast.success("Профилът е записан успешно.", { id: "profile-operation" });
    } catch (error) {
      if (gate.isCurrent(task)) toast.error(profileError(error, "Грешка при записване на профила. Провери връзката и опитай отново."), { id: "profile-operation" });
    } finally {
      if (gate.finish(task)) setOperation(null);
    }
  }

  async function upload(kind: ProfileMediaKind, file: File, position: number) {
    if (!mounted.current || !editor) throw new Error("Профилът не е зареден.");
    const task = gate.begin(`${kind}-upload`);
    if (!task) throw new Error("Изчакай текущата операция.");
    setOperation(task.kind);
    toast.loading("Качване на снимка...", { id: "profile-operation" });
    try {
      const result = await uploadProfileMedia(ownerId, editor.id, kind, file, position, task.controller.signal);
      if (!gate.isCurrent(task)) throw new Error("Операцията е прекратена.");
      setEditor((current) => current ? applyMediaMutation(current, result) : null);
      toast.success(kind === "avatar" ? "Аватарът е качен." : "Корицата е качена.", { id: "profile-operation" });
    } catch (error) {
      const message = profileError(error, "Неуспешно качване на снимка.");
      if (gate.isCurrent(task)) toast.error(message, { id: "profile-operation" });
      // Keep the shared crop editor open with its existing preview on failure.
      throw new Error(message);
    } finally {
      if (gate.finish(task)) setOperation(null);
    }
  }

  async function remove(kind: ProfileMediaKind) {
    if (!mounted.current || !editor) return;
    const task = gate.begin(`${kind}-remove`);
    if (!task) return;
    setOperation(task.kind);
    toast.loading("Изтриване на снимка...", { id: "profile-operation" });
    try {
      const result = await removeProfileMedia(ownerId, editor.id, kind, task.controller.signal);
      if (!gate.isCurrent(task)) return;
      setEditor((current) => current ? applyMediaMutation(current, result) : null);
      toast.success(kind === "avatar" ? "Аватарът е изтрит." : "Корицата е изтрита.", { id: "profile-operation" });
    } catch (error) {
      if (gate.isCurrent(task)) toast.error(profileError(error, "Грешка при изтриване на снимка."), { id: "profile-operation" });
    } finally {
      if (gate.finish(task)) setOperation(null);
    }
  }

  return { editor, loading, loadError, operation, gate, retryLoad, changeField, changeMode, changeSocial, save, upload, remove };
}
