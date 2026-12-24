import { useEffect, useRef, useState, type SetStateAction } from "react";
import toast from "react-hot-toast";
import {
  deleteSection, duplicateSection, getAdminSections, getTrashedSections,
  reorderSections, restoreSection, saveSection, setSectionVisibility,
  type SectionInput, type SitePageKey, type SiteSection,
} from "../api/siteContent";
import { getApiValidationErrorMessage } from "../api/errors";
import {
  applySectionVisibility, isDirtyDraft, moveSectionIds, openNewDraft, openSectionDraft,
  reconcileSiteDraft, sectionSavePayload, SiteEditorError, updateSiteDraft, type SiteDraft,
} from "../features/siteEditor/state";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof SiteEditorError ? error.message : getApiValidationErrorMessage(error, fallback);
}

// The workspace is keyed by page. Its requests, drafts and upload lock are
// scoped to that mounted page; a previous page can never overwrite this one.
export function useSiteEditor(pageKey: SitePageKey) {
  const [items, setItems] = useState<SiteSection[]>([]);
  const [session, setSession] = useState<SiteDraft | null>(null);
  const [trash, setTrash] = useState<SiteSection[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewVersion, setPreviewVersion] = useState(0);
  const lifecycle = useRef({ active: false, locked: false });
  const dirty = isDirtyDraft(session);
  const available = !loading && !loadError;

  useEffect(() => {
    const scope = lifecycle.current;
    let active = true;
    scope.active = true;
    void getAdminSections(pageKey).then(
      data => {
        if (!active) return;
        setItems(data);
        setSession(current => reconcileSiteDraft(current, data, pageKey));
        setLoadError("");
        setLoading(false);
      },
      error => {
        if (!active) return;
        setLoadError(errorMessage(error, "Секциите не могат да бъдат заредени."));
        setLoading(false);
      },
    );
    return () => { active = false; scope.active = false; };
  }, [pageKey]);

  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  function isMounted() { return lifecycle.current.active; }
  function isBlocked() { return !isMounted() || lifecycle.current.locked; }
  function begin(allowUnavailable = false): boolean {
    if (isBlocked() || (!available && !allowUnavailable)) return false;
    lifecycle.current.locked = true;
    setBusy(true);
    return true;
  }
  function finish() {
    lifecycle.current.locked = false;
    if (isMounted()) setBusy(false);
  }
  function reloadPreview() { setPreviewVersion(value => value + 1); }
  function setDraft(update: SetStateAction<SectionInput | null>) {
    const token = session?.token;
    if (!token || !isMounted()) return;
    setSession(current => updateSiteDraft(current, token, draft => {
      const next = typeof update === "function" ? update(draft) : update;
      return next ?? draft;
    }));
  }
  function select(section: SiteSection) {
    if (!available || isBlocked()) return;
    // A click on the current section must not replace its dirty draft.
    if (session?.selected !== section.id) setSession(openSectionDraft(section, pageKey));
    setTrash(null);
  }
  function create(section: SectionInput) {
    if (!available || isBlocked()) return;
    setSession(openNewDraft(section, pageKey));
    setTrash(null);
  }
  function closeTrash() { if (!isBlocked()) setTrash(null); }

  function upsert(section: SiteSection) {
    setItems(current => [...current.filter(item => item.id !== section.id), section]
      .sort((a, b) => a.position - b.position || a.id - b.id));
  }
  async function refresh(): Promise<boolean> {
    try {
      const data = await getAdminSections(pageKey);
      if (!isMounted()) return false;
      setItems(data);
      setSession(current => reconcileSiteDraft(current, data, pageKey));
      setLoadError("");
      return true;
    } catch (error) {
      if (isMounted()) setLoadError(errorMessage(error, "Списъкът не можа да се обнови. Опитай отново."));
      return false;
    }
  }

  // A mutation and its reconciliation use one lock. Even on a network failure
  // check the server before making another write; the request may have committed.
  async function runMutation(write: () => Promise<void>) {
    if (!begin()) return;
    try {
      try { await write(); }
      catch (error) {
        if (isMounted()) {
          toast.error(errorMessage(error, "Заявката не успя. Проверете API и правата."));
          // An uncertain restore must not leave a stale actionable trash list.
          setTrash(null);
        }
      }
      if (isMounted()) {
        const synced = await refresh();
        if (isMounted()) {
          reloadPreview();
          if (!synced) toast.error("Списъкът не е потвърден от сървъра. Обнови го преди нова операция.");
        }
      }
    } finally { finish(); }
  }

  async function retry() {
    if (!begin(true)) return;
    setLoading(true);
    setTrash(null);
    try { await refresh(); }
    finally {
      if (isMounted()) setLoading(false);
      finish();
    }
  }

  async function save() {
    if (!session || trash || !available || isBlocked()) return;
    if (session.selected !== null && !items.some(item => item.id === session.selected && item.key === session.draft.key)) {
      toast.error("Секцията вече не е налична. Избери друга секция.");
      return;
    }
    let payload: SectionInput;
    try { payload = sectionSavePayload(session.draft, pageKey, session.selected === null); }
    catch (error) { toast.error(errorMessage(error, "Невалидна чернова.")); return; }
    await runMutation(async () => {
      const result = await saveSection(payload, session.selected ?? undefined, pageKey);
      if (!isMounted()) return;
      upsert(result);
      setSession(openSectionDraft(result, pageKey));
      toast.success("Секцията е запазена");
    });
  }

  async function remove(section: SiteSection) {
    await runMutation(async () => {
      await deleteSection(section.id, pageKey);
      if (!isMounted()) return;
      setItems(current => current.filter(item => item.id !== section.id));
      setSession(current => current?.selected === section.id ? null : current);
      toast.success("Преместена в кошчето");
    });
  }
  async function duplicate(section: SiteSection) {
    await runMutation(async () => {
      const result = await duplicateSection(section.id, pageKey);
      if (!isMounted()) return;
      upsert(result);
      setSession(openSectionDraft(result, pageKey));
      setTrash(null);
      toast.success("Създадено е скрито копие");
    });
  }
  async function move(index: number, delta: number) {
    const ids = moveSectionIds(items, index, delta);
    if (!ids) return;
    await runMutation(async () => {
      const result = await reorderSections(ids, pageKey);
      if (!isMounted()) return;
      setItems(result);
      setSession(current => reconcileSiteDraft(current, result, pageKey));
      toast.success("Редът е запазен");
    });
  }
  async function toggle(section: SiteSection) {
    await runMutation(async () => {
      const result = await setSectionVisibility(section.id, !section.is_active, pageKey);
      if (!isMounted()) return;
      upsert(result);
      setSession(current => applySectionVisibility(current, result, pageKey));
      toast.success(result.is_active ? "Секцията е активирана" : "Секцията е скрита");
    });
  }
  async function showTrash() {
    if (!begin()) return;
    try {
      const data = await getTrashedSections(pageKey);
      if (isMounted()) setTrash(data);
    } catch (error) {
      if (isMounted()) toast.error(errorMessage(error, "Кошчето не може да бъде заредено."));
    } finally { finish(); }
  }
  async function restore(section: SiteSection) {
    await runMutation(async () => {
      const result = await restoreSection(section.id, pageKey);
      if (!isMounted()) return;
      upsert(result);
      setSession(openSectionDraft(result, pageKey));
      setTrash(null);
      toast.success("Секцията е възстановена");
    });
  }

  return {
    items, draft: session?.draft ?? null, selected: session?.selected ?? null,
    creating: !!session && session.selected === null, dirty, trash, loading, loadError,
    busy, available, previewVersion, reloadPreview, setDraft, select, create, closeTrash,
    isBlocked, beginUpload: begin, finishUpload: finish, isMounted,
    retry, save, remove, duplicate, move, toggle, showTrash, restore,
  };
}
