import { useEffect, useState } from "react";
import { CampusFormModal } from "./CampusFormModal";
import { CampusInstructorsModal } from "./CampusInstructorsModal";
import { FeedbackModal } from "./FeedbackModal";
import {
  createCampusApi,
  deleteCampusApi,
  fetchCampusesApi,
  updateCampusApi,
  type CampusRecord,
} from "../services/api";

/** Admin master data panel for campuses and their instructor slots. */
export function CampusesPanel() {
  const [campuses, setCampuses] = useState<CampusRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionError, setActionError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formCampus, setFormCampus] = useState<CampusRecord | null>(null);
  const [manageCampusId, setManageCampusId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CampusRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function fetchList(showLoading = false) {
    if (showLoading) {
      setIsLoading(true);
    }
    try {
      const rows = await fetchCampusesApi();
      setCampuses(rows);
      setErrorMsg("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to load campuses.");
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchCampusesApi()
      .then((rows) => {
        if (!cancelled) {
          setCampuses(rows);
          setErrorMsg("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Unable to load campuses.");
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
  }, []);

  const selectedCampus = campuses.find((campus) => campus.id === manageCampusId) ?? null;

  function sortCampuses(items: CampusRecord[]): CampusRecord[] {
    return [...items].sort((a, b) => a.name.localeCompare(b.name));
  }

  async function handleCampusSubmit(name: string, maxInstructors: number): Promise<string | null> {
    try {
      if (formMode === "create") {
        const created = await createCampusApi(name, maxInstructors);
        setCampuses((prev) => sortCampuses([...prev, created]));
      } else if (formCampus) {
        const updated = await updateCampusApi(formCampus.id, { name, maxInstructors });
        setCampuses((prev) =>
          sortCampuses(prev.map((item) => (item.id === updated.id ? updated : item)))
        );
      }
      setFormOpen(false);
      setFormCampus(null);
      setActionError("");
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to save campus.";
    }
  }

  async function handleDeleteCampus() {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setActionError("");
    try {
      await deleteCampusApi(deleteTarget.id);
      setCampuses((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to delete campus.");
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="dash-panel" aria-label="Campus Master Data">
      <div className="dash-panel-head">
        <div>
          <h1 className="dash-page-title">Campuses</h1>
          <p className="dash-page-subtitle">
            Manage campuses and how many instructor accounts each campus can hold.
          </p>
        </div>
        <button
          type="button"
          id="create-campus-btn"
          className="dash-btn-primary"
          onClick={() => {
            setFormMode("create");
            setFormCampus(null);
            setFormOpen(true);
          }}
        >
          + New Campus
        </button>
      </div>

      {actionError && (
        <p className="dash-modal-error" role="alert">
          {actionError}
        </p>
      )}

      {isLoading ? (
        <p className="dash-panel-sub">Loading campuses...</p>
      ) : errorMsg ? (
        <div className="campus-list-feedback">
          <p className="dash-modal-error" role="alert">
            {errorMsg}
          </p>
          <button
            type="button"
            className="dash-table-action"
            onClick={() => {
              void fetchList(true);
            }}
          >
            Try again
          </button>
        </div>
      ) : campuses.length === 0 ? (
        <p className="dash-panel-sub">
          No campuses yet. Create the first campus to start assigning instructors.
        </p>
      ) : (
        <div className="dash-scenarios-grid">
          {campuses.map((campus) => (
            <div key={campus.id} className="dash-scenario-card">
              <div className="dash-scenario-head">
                <div>
                  <h2 className="dash-panel-title">{campus.name}</h2>
                  <p className="dash-panel-sub">
                    {campus.instructorCount} / {campus.maxInstructors} instructors
                  </p>
                </div>
              </div>
              <div className="dash-settings-actions">
                <button
                  type="button"
                  className="dash-btn-primary"
                  onClick={() => setManageCampusId(campus.id)}
                >
                  Manage Instructors
                </button>
                <button
                  type="button"
                  className="dash-btn-secondary"
                  onClick={() => {
                    setFormMode("edit");
                    setFormCampus(campus);
                    setFormOpen(true);
                  }}
                >
                  Edit
                </button>
                {campus.instructorCount === 0 && (
                  <button
                    type="button"
                    className="dash-btn-ghost"
                    onClick={() => setDeleteTarget(campus)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <CampusFormModal
        open={formOpen}
        mode={formMode}
        initial={formCampus}
        onSubmit={handleCampusSubmit}
        onClose={() => {
          setFormOpen(false);
          setFormCampus(null);
        }}
      />

      <CampusInstructorsModal
        open={selectedCampus !== null}
        campus={selectedCampus}
        onRefreshCampuses={() => fetchList(false)}
        onClose={() => setManageCampusId(null)}
      />

      <FeedbackModal
        open={deleteTarget !== null}
        kind="error"
        title="Delete Campus"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.name}? This action cannot be undone.`
            : ""
        }
        primaryLabel={isDeleting ? "Deleting..." : "Delete Campus"}
        primaryId="confirm-delete-campus-btn"
        secondaryLabel="Cancel"
        secondaryId="cancel-delete-campus-btn"
        onPrimary={() => {
          void handleDeleteCampus();
        }}
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
          }
        }}
      />
    </section>
  );
}
