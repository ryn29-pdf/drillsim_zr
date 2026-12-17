import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AddInstructorModal } from "./AddInstructorModal";
import { EditInstructorModal } from "./EditInstructorModal";
import { FeedbackModal } from "./FeedbackModal";
import {
  assignInstructorApi,
  createCampusInstructorApi,
  deleteCampusInstructorApi,
  fetchCampusInstructorsApi,
  fetchUnassignedInstructorsApi,
  toggleCampusInstructorApi,
  unassignCampusInstructorApi,
  updateCampusInstructorApi,
  type CampusInstructorRecord,
  type CampusRecord,
} from "../services/api";

interface CampusInstructorsModalProps {
  open: boolean;
  campus: CampusRecord | null;
  onRefreshCampuses: () => Promise<void> | void;
  onClose: () => void;
}

/** Admin dialog for configuring the instructor accounts inside one campus. */
export function CampusInstructorsModal({
  open,
  campus,
  onRefreshCampuses,
  onClose,
}: CampusInstructorsModalProps) {
  const [instructors, setInstructors] = useState<CampusInstructorRecord[]>([]);
  const [unassigned, setUnassigned] = useState<CampusInstructorRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<CampusInstructorRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CampusInstructorRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const campusId = campus?.id ?? null;

  async function loadData() {
    if (!campusId) return;
    setIsLoading(true);
    setErrorMsg("");
    try {
      const [campusInstructors, unassignedInstructors] = await Promise.all([
        fetchCampusInstructorsApi(campusId),
        fetchUnassignedInstructorsApi(),
      ]);
      setInstructors(campusInstructors);
      setUnassigned(unassignedInstructors);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to load instructors.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (!open || !campusId) return;
    setActionError("");
    setAddOpen(false);
    setEditTarget(null);
    setDeleteTarget(null);
    setIsDeleting(false);
    setInstructors([]);
    setUnassigned([]);
    let cancelled = false;

    setIsLoading(true);
    setErrorMsg("");
    Promise.all([fetchCampusInstructorsApi(campusId), fetchUnassignedInstructorsApi()])
      .then(([campusInstructors, unassignedInstructors]) => {
        if (!cancelled) {
          setInstructors(campusInstructors);
          setUnassigned(unassignedInstructors);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Unable to load instructors.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, campusId]);

  useEffect(() => {
    if (!open || addOpen || editTarget || deleteTarget) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, addOpen, editTarget, deleteTarget, onClose]);

  if (!open || !campus) return null;

  const atLimit = instructors.length >= campus.maxInstructors;

  async function handleToggleInstructor(instructor: CampusInstructorRecord) {
    if (!campus) return;
    setActionError("");
    setBusyId(instructor.id);
    try {
      const updated = await toggleCampusInstructorApi(campus.id, instructor.id);
      setInstructors((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to update instructor status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnassign(instructor: CampusInstructorRecord) {
    if (!campus) return;
    setActionError("");
    setBusyId(instructor.id);
    try {
      await unassignCampusInstructorApi(campus.id, instructor.id);
      setInstructors((prev) => prev.filter((item) => item.id !== instructor.id));
      setUnassigned((prev) => [...prev, instructor].sort((a, b) => a.username.localeCompare(b.username)));
      await onRefreshCampuses();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to unassign instructor.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddNew(
    displayName: string,
    username: string,
    password: string
  ): Promise<string | null> {
    if (!campus) return "Campus not found.";
    try {
      await createCampusInstructorApi(campus.id, {
        username,
        displayName: displayName || undefined,
        password,
      });
      setAddOpen(false);
      await loadData();
      await onRefreshCampuses();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to create instructor account.";
    }
  }

  async function handleAssign(userId: string): Promise<string | null> {
    if (!campus) return "Campus not found.";
    try {
      await assignInstructorApi(campus.id, userId);
      setAddOpen(false);
      await loadData();
      await onRefreshCampuses();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to assign instructor.";
    }
  }

  async function handleUpdateInstructor(
    instructorId: string,
    displayName: string,
    username: string,
    password: string
  ): Promise<string | null> {
    if (!campus) return "Campus not found.";
    try {
      const updated = await updateCampusInstructorApi(campus.id, instructorId, {
        username,
        displayName: displayName || undefined,
        password: password || undefined,
      });
      setInstructors((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setEditTarget(null);
      await onRefreshCampuses();
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to update instructor.";
    }
  }

  async function handleDeleteInstructor() {
    if (!campus || !deleteTarget || isDeleting) return;
    setActionError("");
    setIsDeleting(true);
    try {
      await deleteCampusInstructorApi(campus.id, deleteTarget.id);
      setInstructors((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      await onRefreshCampuses();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to delete instructor.");
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return createPortal(
    <div
      id="campus-instructors-backdrop"
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !addOpen &&
          !editTarget &&
          !deleteTarget
        ) {
          onClose();
        }
      }}
    >
      <div
        id="campus-instructors-modal"
        className="modal-dialog campus-instructors-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="campus-instructors-title"
      >
        <div className="modal-header">
          <div className="modal-heading-group">
            <span className="modal-icon modal-icon--student" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 21h18" />
                <path d="M5 21V7l7-4 7 4v14" />
                <path d="M9 21v-6h6v6" />
              </svg>
            </span>
            <div>
              <h2 id="campus-instructors-title" className="modal-title">
                {campus.name}
              </h2>
              <p className="dash-panel-sub">
                {instructors.length} / {campus.maxInstructors} instructors
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close campus instructors dialog"
            onClick={onClose}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="campus-instructors-toolbar">
          <p className="dash-panel-sub">
            Instructor accounts in this campus. Unassigning removes the campus link and keeps the
            account and its tokens intact.
          </p>
          <button
            type="button"
            id="open-add-instructor-btn"
            className="dash-btn-primary"
            onClick={() => setAddOpen(true)}
            disabled={atLimit}
            aria-describedby={atLimit ? "campus-limit-note" : undefined}
          >
            + Add Instructor
          </button>
        </div>

        {atLimit && (
          <p id="campus-limit-note" className="field-helper" role="status">
            This campus has reached its maximum of {campus.maxInstructors} instructors.
          </p>
        )}

        {actionError && (
          <p className="dash-modal-error" role="alert">
            {actionError}
          </p>
        )}

        {isLoading ? (
          <p className="dash-panel-sub">Loading instructors...</p>
        ) : errorMsg ? (
          <div className="campus-instructors-feedback">
            <p className="dash-modal-error" role="alert">
              {errorMsg}
            </p>
            <button type="button" className="dash-table-action" onClick={loadData}>
              Try again
            </button>
          </div>
        ) : instructors.length === 0 ? (
          <p className="dash-panel-sub">
            No instructors in this campus yet. Add an instructor account or assign an existing one.
          </p>
        ) : (
          <div className="campus-instructor-list">
            {instructors.map((instructor) => (
              <div key={instructor.id} className="campus-instructor-row">
                <div className="campus-instructor-identity">
                  <p className="dash-token-name">{instructor.displayName}</p>
                  <p className="dash-panel-sub">{instructor.username}</p>
                </div>
                <div className="campus-instructor-actions">
                  <button
                    type="button"
                    className="dash-token-status-btn"
                    aria-label={`Toggle status for ${instructor.username}`}
                    disabled={busyId === instructor.id}
                    onClick={() => handleToggleInstructor(instructor)}
                  >
                    <span
                      className={
                        instructor.active
                          ? "dash-status-pill dash-status--ok"
                          : "dash-status-pill dash-status--muted"
                      }
                    >
                      <span className="dash-status-dot" aria-hidden="true" />
                      <span>{instructor.active ? "Active" : "Inactive"}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="dash-table-action"
                    disabled={busyId === instructor.id}
                    onClick={() => setEditTarget(instructor)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="dash-table-action"
                    disabled={busyId === instructor.id}
                    onClick={() => handleUnassign(instructor)}
                  >
                    Unassign
                  </button>
                  <button
                    type="button"
                    className="dash-table-action campus-danger-btn"
                    disabled={busyId === instructor.id || isDeleting}
                    onClick={() => setDeleteTarget(instructor)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions campus-instructors-footer">
          <button
            type="button"
            className="modal-btn modal-btn-ghost"
            onClick={onClose}
            disabled={addOpen || editTarget !== null}
          >
            Close
          </button>
        </div>

        <AddInstructorModal
          open={addOpen}
          campusName={campus.name}
          unassigned={unassigned}
          onAddNew={handleAddNew}
          onAssign={handleAssign}
          onClose={() => setAddOpen(false)}
        />

        <EditInstructorModal
          open={editTarget !== null}
          campusName={campus.name}
          instructor={editTarget}
          onUpdate={(displayName, username, password) =>
            handleUpdateInstructor(editTarget?.id ?? "", displayName, username, password)
          }
          onClose={() => setEditTarget(null)}
        />

        <FeedbackModal
          open={deleteTarget !== null}
          kind="error"
          title="Delete Instructor"
          message={
            deleteTarget
              ? `Delete ${deleteTarget.displayName} (${deleteTarget.username})? This account will be removed and cannot sign in again. Tokens created by this instructor will stay but lose their owner.`
              : ""
          }
          primaryLabel={isDeleting ? "Deleting..." : "Delete Instructor"}
          primaryId="confirm-delete-instructor-btn"
          secondaryLabel="Cancel"
          secondaryId="cancel-delete-instructor-btn"
          onPrimary={() => {
            void handleDeleteInstructor();
          }}
          onClose={() => {
            if (!isDeleting) {
              setDeleteTarget(null);
            }
          }}
        />
      </div>
    </div>,
    document.body
  );
}
